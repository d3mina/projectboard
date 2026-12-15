using System.Text.Json;
using System.Text.RegularExpressions;
using ProjectBoard.Models;

namespace ProjectBoard.Services;

// Filesystem-only store over _board/. Reads hit disk directly so host-side edits appear
// immediately; mutations serialize through an in-process SemaphoreSlim and write via
// temp-file + atomic overwrite move.
public sealed partial class BoardStore
{
    private static readonly string[] SupportedTextExtensions = [".txt", ".md", ".html"];
    private static readonly HashSet<string> SupportedImageExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"
    };

    private static readonly string[] AccentCycle =
    [
        "#99C794", "#6699CC", "#F9AE58", "#5FB4B4", "#C695C6", "#F97B58", "#EC5F67", "#FAC761"
    ];

    private readonly SemaphoreSlim _writeLock = new(1, 1);

    public string RootDir { get; }
    public string ProjectsDir { get; }
    public string ArchiveDir { get; }
    public string WorkspacesPath { get; }

    public BoardStore(string rootDir)
    {
        RootDir = Path.GetFullPath(rootDir);
        ProjectsDir = Path.Combine(RootDir, "projects");
        ArchiveDir = Path.Combine(RootDir, "archive");
        WorkspacesPath = Path.Combine(RootDir, "workspaces.json");
        EnsureInitialized();
    }

    public void EnsureInitialized()
    {
        Directory.CreateDirectory(RootDir);
        Directory.CreateDirectory(ProjectsDir);
        Directory.CreateDirectory(ArchiveDir);

        if (!File.Exists(WorkspacesPath))
        {
            var initial = new WorkspacesFile
            {
                Workspaces =
                [
                    new WorkspaceRecord
                    {
                        Id = "all",
                        Short = "ALL",
                        Name = "All Projects",
                        Accent = "#F9AE58",
                        AutoIncludeNew = true,
                        Projects = [],
                        Shelved = []
                    }
                ]
            };
            WriteJsonAtomic(WorkspacesPath, initial);
        }
    }

    // --- Validation & Sanitization ---

    public static string SanitizeSlug(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return "";
        var lower = raw.Trim().ToLowerInvariant();
        var cleaned = SlugBadCharsRegex().Replace(lower, "-");
        cleaned = MultiHyphenRegex().Replace(cleaned, "-").Trim('-');
        return cleaned.Length > 64 ? cleaned[..64].Trim('-') : cleaned;
    }

    public static bool IsValidSlug(string? slug) =>
        !string.IsNullOrEmpty(slug) && slug.Length <= 64 && ValidSlugRegex().IsMatch(slug);

    public static bool IsValidTextFilename(string? filename)
    {
        if (string.IsNullOrWhiteSpace(filename)) return false;
        if (filename.Contains('/') || filename.Contains('\\') || filename.Contains("..")) return false;
        if (filename != Path.GetFileName(filename)) return false;
        if (!SafeFilenameRegex().IsMatch(filename)) return false;
        var ext = Path.GetExtension(filename).ToLowerInvariant();
        return SupportedTextExtensions.Contains(ext);
    }

    public static bool IsValidImageFilename(string? filename)
    {
        if (string.IsNullOrWhiteSpace(filename)) return false;
        if (filename.Contains('/') || filename.Contains('\\') || filename.Contains("..")) return false;
        if (filename != Path.GetFileName(filename)) return false;
        var ext = Path.GetExtension(filename);
        return SupportedImageExtensions.Contains(ext);
    }

    public static string NormalizeGithubRepo(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw)) return "";
        var s = raw.Trim();
        if (s.StartsWith("https://github.com/", StringComparison.OrdinalIgnoreCase))
            s = s["https://github.com/".Length..];
        else if (s.StartsWith("http://github.com/", StringComparison.OrdinalIgnoreCase))
            s = s["http://github.com/".Length..];
        s = s.Trim('/');
        if (s.EndsWith(".git", StringComparison.OrdinalIgnoreCase))
            s = s[..^4];
        var parts = s.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length != 2) return "";
        return $"{parts[0]}/{parts[1]}";
    }

    public static string SafePhotoFilename(string? originalName, string? contentType)
    {
        var ext = Path.GetExtension(originalName ?? "").ToLowerInvariant();
        if (!SupportedImageExtensions.Contains(ext))
        {
            ext = contentType?.ToLowerInvariant() switch
            {
                "image/png" => ".png",
                "image/webp" => ".webp",
                "image/gif" => ".gif",
                "image/avif" => ".avif",
                _ => ".jpg"
            };
        }

        var stem = Path.GetFileNameWithoutExtension(originalName ?? "photo");
        stem = SlugBadCharsRegex().Replace(stem.ToLowerInvariant(), "-").Trim('-');
        if (string.IsNullOrEmpty(stem)) stem = "photo";
        if (stem.Length > 36) stem = stem[..36].Trim('-');
        var stamp = DateTimeOffset.UtcNow.ToString("yyyyMMdd-HHmmss");
        var rand = Guid.NewGuid().ToString("N")[..4];
        return $"{stamp}-{stem}-{rand}{ext}";
    }

    public static string ImageExtensionFromUpload(string? originalName, string? contentType)
    {
        var ext = Path.GetExtension(originalName ?? "").ToLowerInvariant();
        if (SupportedImageExtensions.Contains(ext)) return ext;
        return contentType?.ToLowerInvariant() switch
        {
            "image/png" => ".png",
            "image/webp" => ".webp",
            "image/gif" => ".gif",
            "image/avif" => ".avif",
            _ => ".jpg"
        };
    }

    // --- Direct Disk Reads ---

    public WorkspacesFile ReadWorkspaces()
    {
        EnsureInitialized();
        var data = ReadJson<WorkspacesFile>(WorkspacesPath) ?? new WorkspacesFile();
        if (data.Workspaces.Count == 0)
        {
            data.Workspaces.Add(new WorkspaceRecord
            {
                Id = "all",
                Short = "ALL",
                Name = "All Projects",
                Accent = "#F9AE58",
                AutoIncludeNew = true
            });
        }
        return data;
    }

    public BoardSnapshotResponse ReadBoardSnapshot()
    {
        var wsFile = ReadWorkspaces();
        var activeProjects = new Dictionary<string, ProjectDetailResponse>(StringComparer.Ordinal);

        if (Directory.Exists(ProjectsDir))
        {
            foreach (var dir in Directory.EnumerateDirectories(ProjectsDir).OrderBy(d => d, StringComparer.OrdinalIgnoreCase))
            {
                var slug = Path.GetFileName(dir);
                if (!IsValidSlug(slug)) continue;
                var detail = ReadProjectFromDir(slug, dir, isArchived: false);
                activeProjects[slug] = detail;
            }
        }

        // Reflect drop-in project folders in autoIncludeNew workspaces without mutating on read,
        // and filter out stale slugs that no longer exist on disk.
        var activeSet = activeProjects.Keys.ToHashSet(StringComparer.Ordinal);
        foreach (var ws in wsFile.Workspaces)
        {
            ws.Projects = ws.Projects.Where(activeSet.Contains).Distinct(StringComparer.Ordinal).ToList();
            ws.Shelved = ws.Shelved.Where(s => ws.Projects.Contains(s, StringComparer.Ordinal)).Distinct(StringComparer.Ordinal).ToList();
            if (ws.AutoIncludeNew)
            {
                foreach (var slug in activeProjects.Keys)
                {
                    if (!ws.Projects.Contains(slug, StringComparer.Ordinal))
                        ws.Projects.Add(slug);
                }
            }
        }

        var archived = new List<ArchivedSummaryResponse>();
        if (Directory.Exists(ArchiveDir))
        {
            foreach (var dir in Directory.EnumerateDirectories(ArchiveDir).OrderBy(d => d, StringComparer.OrdinalIgnoreCase))
            {
                var slug = Path.GetFileName(dir);
                if (!IsValidSlug(slug)) continue;
                var detail = ReadProjectFromDir(slug, dir, isArchived: true);
                var searchChunks = new List<string> { detail.Title, detail.Slug, detail.Archive?.Summary ?? "" };
                foreach (var c in detail.Cards)
                {
                    if (c.Type == "file" && !string.IsNullOrEmpty(c.Content))
                        searchChunks.Add(c.Content);
                }
                archived.Add(new ArchivedSummaryResponse
                {
                    Slug = detail.Slug,
                    Title = detail.Title,
                    Accent = detail.Accent,
                    CoverUrl = detail.CoverUrl,
                    Archive = detail.Archive ?? new ArchiveRecord { State = "finished", ClosedAt = "", Summary = "" },
                    SearchText = string.Join('\n', searchChunks)
                });
            }
        }

        return new BoardSnapshotResponse
        {
            Workspaces = wsFile.Workspaces,
            Projects = activeProjects,
            Archived = archived
        };
    }

    public List<ProjectIndexItemResponse> ReadProjectIndex(bool includeArchived)
    {
        var snap = ReadBoardSnapshot();
        var result = new List<ProjectIndexItemResponse>();

        foreach (var (slug, proj) in snap.Projects)
        {
            var wsIds = snap.Workspaces
                .Where(w => w.Projects.Contains(slug, StringComparer.Ordinal))
                .Select(w => w.Id)
                .ToList();
            var openTodos = proj.Cards
                .Where(c => c.Type == "file" && !string.IsNullOrEmpty(c.Content))
                .Sum(c => CountOpenTodos(c.Content!));

            result.Add(new ProjectIndexItemResponse
            {
                Slug = slug,
                Title = proj.Title,
                Accent = proj.Accent,
                ShelfNote = proj.ShelfNote,
                Github = proj.Github,
                Workspaces = wsIds,
                OpenTodos = openTodos,
                UpdatedAt = proj.UpdatedAt,
                Archive = null
            });
        }

        if (includeArchived)
        {
            foreach (var arch in snap.Archived)
            {
                result.Add(new ProjectIndexItemResponse
                {
                    Slug = arch.Slug,
                    Title = arch.Title,
                    Accent = arch.Accent,
                    ShelfNote = "",
                    Github = null,
                    Workspaces = [],
                    OpenTodos = 0,
                    UpdatedAt = DateTimeOffset.UtcNow,
                    Archive = arch.Archive
                });
            }
        }

        return result;
    }

    public ProjectDetailResponse? ReadProject(string slug)
    {
        if (!IsValidSlug(slug)) return null;
        var activeDir = Path.Combine(ProjectsDir, slug);
        if (Directory.Exists(activeDir))
            return ReadProjectFromDir(slug, activeDir, isArchived: false);

        var archDir = Path.Combine(ArchiveDir, slug);
        if (Directory.Exists(archDir))
            return ReadProjectFromDir(slug, archDir, isArchived: true);

        return null;
    }

    public List<(string Slug, string GithubRepo)> ListActiveGithubProjects()
    {
        var list = new List<(string, string)>();
        if (!Directory.Exists(ProjectsDir)) return list;
        foreach (var dir in Directory.EnumerateDirectories(ProjectsDir))
        {
            var slug = Path.GetFileName(dir);
            if (!IsValidSlug(slug)) continue;
            var pj = ReadJson<ProjectJson>(Path.Combine(dir, "project.json"));
            var repo = NormalizeGithubRepo(pj?.Github);
            if (!string.IsNullOrEmpty(repo))
                list.Add((slug, repo));
        }
        return list;
    }

    public string? ReadProjectTextFile(string slug, string filename)
    {
        if (!IsValidSlug(slug) || !IsValidTextFilename(filename)) return null;
        var dir = FindProjectDir(slug);
        if (dir is null) return null;
        var path = Path.Combine(dir, filename);
        return File.Exists(path) ? File.ReadAllText(path) : null;
    }

    public (string FullPath, string ContentType)? ResolveMediaFile(string slug, string relativePath)
    {
        if (!IsValidSlug(slug) || string.IsNullOrWhiteSpace(relativePath)) return null;
        var dir = FindProjectDir(slug);
        if (dir is null) return null;

        var normalizedRel = relativePath.Replace('\\', '/').TrimStart('/');
        if (normalizedRel.Contains("..")) return null;

        var full = Path.GetFullPath(Path.Combine(dir, normalizedRel));
        var dirPrefix = Path.GetFullPath(dir) + Path.DirectorySeparatorChar;
        if (!full.StartsWith(dirPrefix, StringComparison.Ordinal)) return null;
        if (!File.Exists(full)) return null;

        var ext = Path.GetExtension(full).ToLowerInvariant();
        if (!SupportedImageExtensions.Contains(ext)) return null;

        var contentType = ext switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            ".gif" => "image/gif",
            ".avif" => "image/avif",
            _ => "image/jpeg"
        };
        return (full, contentType);
    }

    // --- Mutations (Serialized & Atomic) ---

    public async Task<(bool Ok, string? Error, WorkspaceRecord? Workspace)> CreateWorkspaceAsync(CreateWorkspaceRequest req)
    {
        var name = (req.Name ?? "").Trim();
        if (string.IsNullOrEmpty(name))
            return (false, "Workspace name cannot be empty.", null);

        var id = SanitizeSlug(string.IsNullOrWhiteSpace(req.Id) ? name : req.Id);
        if (!IsValidSlug(id))
            return (false, "Workspace id must use lowercase letters, numbers, or hyphens.", null);

        var shortLabel = (req.Short ?? "").Trim();
        if (string.IsNullOrEmpty(shortLabel))
            shortLabel = name.Length <= 4 ? name.ToUpperInvariant() : name[..3].ToUpperInvariant();
        if (shortLabel.Length > 6) shortLabel = shortLabel[..6];

        await _writeLock.WaitAsync();
        try
        {
            var wsFile = ReadWorkspaces();
            if (wsFile.Workspaces.Any(w => string.Equals(w.Id, id, StringComparison.Ordinal)))
                return (false, $"Workspace \"{id}\" already exists.", null);

            var accent = !string.IsNullOrWhiteSpace(req.Accent)
                ? req.Accent.Trim()
                : AccentCycle[wsFile.Workspaces.Count % AccentCycle.Length];

            var created = new WorkspaceRecord
            {
                Id = id,
                Short = shortLabel.ToUpperInvariant(),
                Name = name,
                Accent = accent,
                AutoIncludeNew = req.AutoIncludeNew,
                Projects = (req.Projects ?? []).Where(IsValidSlug).Distinct(StringComparer.Ordinal).ToList(),
                Shelved = []
            };
            wsFile.Workspaces.Add(created);
            WriteJsonAtomic(WorkspacesPath, wsFile);
            return (true, null, created);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, WorkspaceRecord? Workspace)> PatchWorkspaceAsync(string id, PatchWorkspaceRequest req)
    {
        await _writeLock.WaitAsync();
        try
        {
            var wsFile = ReadWorkspaces();
            var ws = wsFile.Workspaces.FirstOrDefault(w => string.Equals(w.Id, id, StringComparison.Ordinal));
            if (ws is null) return (false, "Workspace not found.", null);

            if (req.Name is not null)
            {
                var name = req.Name.Trim();
                if (string.IsNullOrEmpty(name)) return (false, "Workspace name cannot be empty.", null);
                ws.Name = name;
            }
            if (req.Short is not null)
            {
                var sh = req.Short.Trim().ToUpperInvariant();
                if (!string.IsNullOrEmpty(sh)) ws.Short = sh.Length > 6 ? sh[..6] : sh;
            }
            if (!string.IsNullOrWhiteSpace(req.Accent)) ws.Accent = req.Accent.Trim();
            if (req.AutoIncludeNew.HasValue) ws.AutoIncludeNew = req.AutoIncludeNew.Value;
            if (req.Projects is not null)
            {
                ws.Projects = req.Projects.Where(IsValidSlug).Distinct(StringComparer.Ordinal).ToList();
                ws.Shelved = ws.Shelved.Where(s => ws.Projects.Contains(s, StringComparer.Ordinal)).ToList();
            }
            if (req.Shelved is not null)
            {
                ws.Shelved = req.Shelved.Where(s => ws.Projects.Contains(s, StringComparer.Ordinal)).Distinct(StringComparer.Ordinal).ToList();
            }

            WriteJsonAtomic(WorkspacesPath, wsFile);
            return (true, null, ws);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error)> SetProjectShelvedAsync(string workspaceId, string slug, bool shelved)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.");
        await _writeLock.WaitAsync();
        try
        {
            var wsFile = ReadWorkspaces();
            var ws = wsFile.Workspaces.FirstOrDefault(w => string.Equals(w.Id, workspaceId, StringComparison.Ordinal));
            if (ws is null) return (false, "Workspace not found.");
            if (!Directory.Exists(Path.Combine(ProjectsDir, slug))) return (false, "Project not found.");

            if (!ws.Projects.Contains(slug, StringComparer.Ordinal))
                ws.Projects.Add(slug);

            if (shelved)
            {
                if (!ws.Shelved.Contains(slug, StringComparer.Ordinal))
                    ws.Shelved.Add(slug);
            }
            else
            {
                ws.Shelved.RemoveAll(s => string.Equals(s, slug, StringComparison.Ordinal));
            }

            WriteJsonAtomic(WorkspacesPath, wsFile);
            return (true, null);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error)> DeleteWorkspaceAsync(string id)
    {
        await _writeLock.WaitAsync();
        try
        {
            var wsFile = ReadWorkspaces();
            if (wsFile.Workspaces.Count <= 1)
                return (false, "Cannot delete the last remaining workspace.");

            var removed = wsFile.Workspaces.RemoveAll(w => string.Equals(w.Id, id, StringComparison.Ordinal));
            if (removed == 0) return (false, "Workspace not found.");

            WriteJsonAtomic(WorkspacesPath, wsFile);
            return (true, null);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> CreateProjectAsync(CreateProjectRequest req)
    {
        var title = (req.Title ?? "").Trim();
        if (string.IsNullOrEmpty(title))
            return (false, "Project title cannot be empty.", null);

        var slug = SanitizeSlug(string.IsNullOrWhiteSpace(req.Slug) ? title : req.Slug);
        if (!IsValidSlug(slug))
            return (false, "Slug must use lowercase letters, numbers, or hyphens.", null);

        var githubRepo = NormalizeGithubRepo(req.Github);

        await _writeLock.WaitAsync();
        try
        {
            var projDir = Path.Combine(ProjectsDir, slug);
            var archDir = Path.Combine(ArchiveDir, slug);
            if (Directory.Exists(projDir) || Directory.Exists(archDir))
                return (false, $"A project with slug \"{slug}\" already exists.", null);

            var existingCount = Directory.Exists(ProjectsDir) ? Directory.GetDirectories(ProjectsDir).Length : 0;
            var accent = !string.IsNullOrWhiteSpace(req.Accent)
                ? req.Accent.Trim()
                : AccentCycle[existingCount % AccentCycle.Length];

            Directory.CreateDirectory(projDir);
            var now = DateTimeOffset.UtcNow;

            var pj = new ProjectJson
            {
                Title = title,
                Accent = accent,
                Cover = null,
                ShelfNote = (req.ShelfNote ?? "").Trim(),
                Github = string.IsNullOrEmpty(githubRepo) ? null : githubRepo,
                Archive = null,
                UpdatedAt = now,
                Cards =
                [
                    new CardEntry { Type = "file", File = "notes.txt" },
                    new CardEntry { Type = "commits" },
                    new CardEntry { Type = "prs" },
                    new CardEntry { Type = "issues" },
                    new CardEntry { Type = "ai", Limit = 6 },
                    new CardEntry { Type = "gallery", Dir = "photos" }
                ]
            };

            var initialNotes = req.InitialNotes ?? "";
            WriteTextAtomic(Path.Combine(projDir, "notes.txt"), initialNotes);
            WriteJsonAtomic(Path.Combine(projDir, "project.json"), pj);

            // Add to requested workspaces and any autoIncludeNew workspaces.
            var wsFile = ReadWorkspaces();
            var requestedWs = (req.Workspaces ?? []).ToHashSet(StringComparer.Ordinal);
            var addedAnywhere = false;
            foreach (var ws in wsFile.Workspaces)
            {
                if (ws.AutoIncludeNew || requestedWs.Contains(ws.Id))
                {
                    if (!ws.Projects.Contains(slug, StringComparer.Ordinal))
                        ws.Projects.Insert(0, slug);
                    addedAnywhere = true;
                }
            }
            if (!addedAnywhere && wsFile.Workspaces.Count > 0)
            {
                wsFile.Workspaces[0].Projects.Insert(0, slug);
            }
            WriteJsonAtomic(WorkspacesPath, wsFile);

            return (true, null, ReadProjectFromDir(slug, projDir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project, bool GithubChanged)> PatchProjectAsync(string currentSlug, PatchProjectRequest req)
    {
        if (!IsValidSlug(currentSlug)) return (false, "Invalid project slug.", null, false);

        await _writeLock.WaitAsync();
        try
        {
            var currentDir = Path.Combine(ProjectsDir, currentSlug);
            if (!Directory.Exists(currentDir))
                return (false, "Project not found.", null, false);

            var pj = ReadProjectJson(currentSlug, currentDir);
            var finalSlug = currentSlug;
            var githubChanged = false;

            if (req.Title is not null)
            {
                var clean = req.Title.Trim();
                if (string.IsNullOrEmpty(clean))
                    return (false, "Project name cannot be empty.", null, false);
                pj.Title = clean;
            }

            if (req.Slug is not null)
            {
                var nextSlug = SanitizeSlug(req.Slug);
                if (!IsValidSlug(nextSlug))
                    return (false, "Slug must use lowercase letters, numbers, or hyphens.", null, false);
                if (!string.Equals(nextSlug, currentSlug, StringComparison.Ordinal))
                {
                    if (Directory.Exists(Path.Combine(ProjectsDir, nextSlug)) || Directory.Exists(Path.Combine(ArchiveDir, nextSlug)))
                        return (false, $"A project with slug \"{nextSlug}\" already exists.", null, false);
                    finalSlug = nextSlug;
                }
            }

            if (req.Workspaces is not null && req.Workspaces.Count == 0)
                return (false, "Keep the project in at least one workspace (or archive it instead).", null, false);

            if (!string.IsNullOrWhiteSpace(req.Accent))
                pj.Accent = req.Accent.Trim();

            if (req.ShelfNote is not null)
                pj.ShelfNote = req.ShelfNote.Trim();

            if (req.ClearGithub || req.Github is not null)
            {
                var nextRepo = req.ClearGithub ? "" : NormalizeGithubRepo(req.Github);
                if (!req.ClearGithub && !string.IsNullOrWhiteSpace(req.Github) && string.IsNullOrEmpty(nextRepo))
                    return (false, "GitHub repo must be formatted as owner/repo.", null, false);

                var prevRepo = pj.Github ?? "";
                if (!string.Equals(prevRepo, nextRepo, StringComparison.OrdinalIgnoreCase))
                {
                    pj.Github = string.IsNullOrEmpty(nextRepo) ? null : nextRepo;
                    githubChanged = true;
                    // Clear old feed file when repo changes or disconnects so stale repo data never lingers.
                    var ghFeedPath = Path.Combine(currentDir, ".feeds", "github.json");
                    if (File.Exists(ghFeedPath)) File.Delete(ghFeedPath);
                }
            }

            if (req.Cards is not null)
            {
                pj.Cards = req.Cards;
            }

            EnsureStandardCards(pj);
            pj.UpdatedAt = DateTimeOffset.UtcNow;

            var targetDir = currentDir;
            if (!string.Equals(finalSlug, currentSlug, StringComparison.Ordinal))
            {
                targetDir = Path.Combine(ProjectsDir, finalSlug);
                Directory.Move(currentDir, targetDir);
            }

            WriteJsonAtomic(Path.Combine(targetDir, "project.json"), pj);

            if (!string.Equals(finalSlug, currentSlug, StringComparison.Ordinal) || req.Workspaces is not null)
            {
                var wsFile = ReadWorkspaces();
                if (!string.Equals(finalSlug, currentSlug, StringComparison.Ordinal))
                {
                    foreach (var w in wsFile.Workspaces)
                    {
                        w.Projects = w.Projects.Select(s => s == currentSlug ? finalSlug : s).ToList();
                        w.Shelved = w.Shelved.Select(s => s == currentSlug ? finalSlug : s).ToList();
                    }
                }
                if (req.Workspaces is not null)
                {
                    var selected = req.Workspaces.ToHashSet(StringComparer.Ordinal);
                    foreach (var w in wsFile.Workspaces)
                    {
                        var has = w.Projects.Contains(finalSlug, StringComparer.Ordinal);
                        if (selected.Contains(w.Id) && !has)
                        {
                            w.Projects.Add(finalSlug);
                        }
                        else if (!selected.Contains(w.Id) && has)
                        {
                            w.Projects.RemoveAll(s => s == finalSlug);
                            w.Shelved.RemoveAll(s => s == finalSlug);
                        }
                    }
                }
                WriteJsonAtomic(WorkspacesPath, wsFile);
            }

            return (true, null, ReadProjectFromDir(finalSlug, targetDir, isArchived: false), githubChanged);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error)> ArchiveProjectAsync(string slug, ArchiveProjectRequest req)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.");
        var state = string.Equals(req.State, "cancelled", StringComparison.OrdinalIgnoreCase) ? "cancelled" : "finished";

        await _writeLock.WaitAsync();
        try
        {
            var srcDir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(srcDir)) return (false, "Project not found.");
            var dstDir = Path.Combine(ArchiveDir, slug);
            if (Directory.Exists(dstDir)) return (false, $"An archived project with slug \"{slug}\" already exists.");

            var pj = ReadProjectJson(slug, srcDir);
            var summary = (req.Summary ?? "").Trim();
            if (string.IsNullOrEmpty(summary))
            {
                summary = !string.IsNullOrWhiteSpace(pj.ShelfNote)
                    ? pj.ShelfNote
                    : (state == "finished" ? "Completed." : "Cancelled.");
            }

            pj.Archive = new ArchiveRecord
            {
                State = state,
                ClosedAt = DateTimeOffset.UtcNow.ToString("MMM yyyy"),
                Summary = summary
            };
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(srcDir, "project.json"), pj);

            Directory.Move(srcDir, dstDir);

            var wsFile = ReadWorkspaces();
            foreach (var w in wsFile.Workspaces)
            {
                w.Projects.RemoveAll(s => s == slug);
                w.Shelved.RemoveAll(s => s == slug);
            }
            WriteJsonAtomic(WorkspacesPath, wsFile);
            return (true, null);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> RestoreProjectAsync(string slug, string? targetWorkspaceId = null)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);

        await _writeLock.WaitAsync();
        try
        {
            var srcDir = Path.Combine(ArchiveDir, slug);
            if (!Directory.Exists(srcDir)) return (false, "Archived project not found.", null);
            var dstDir = Path.Combine(ProjectsDir, slug);
            if (Directory.Exists(dstDir)) return (false, $"An active project with slug \"{slug}\" already exists.", null);

            Directory.Move(srcDir, dstDir);

            var pj = ReadProjectJson(slug, dstDir);
            pj.Archive = null;
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dstDir, "project.json"), pj);

            var wsFile = ReadWorkspaces();
            var added = false;
            foreach (var w in wsFile.Workspaces)
            {
                if (w.AutoIncludeNew || (!string.IsNullOrEmpty(targetWorkspaceId) && w.Id == targetWorkspaceId))
                {
                    if (!w.Projects.Contains(slug, StringComparer.Ordinal))
                        w.Projects.Insert(0, slug);
                    w.Shelved.RemoveAll(s => s == slug);
                    added = true;
                }
            }
            if (!added && wsFile.Workspaces.Count > 0)
            {
                var first = wsFile.Workspaces[0];
                if (!first.Projects.Contains(slug, StringComparer.Ordinal))
                    first.Projects.Insert(0, slug);
            }
            WriteJsonAtomic(WorkspacesPath, wsFile);

            return (true, null, ReadProjectFromDir(slug, dstDir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> WriteTextFileAsync(string slug, string filename, string content)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);
        if (!IsValidTextFilename(filename)) return (false, "Filename must be a plain .txt, .md, or .html file.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            WriteTextAtomic(Path.Combine(dir, filename), content ?? "");

            var pj = ReadProjectJson(slug, dir);
            if (!pj.Cards.Any(c => c.Type == "file" && string.Equals(c.File, filename, StringComparison.Ordinal)))
            {
                pj.Cards.Insert(0, new CardEntry { Type = "file", File = filename });
            }
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error)> DeleteTextFileAsync(string slug, string filename)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.");
        if (!IsValidTextFilename(filename)) return (false, "Invalid filename.");

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.");
            var path = Path.Combine(dir, filename);
            if (File.Exists(path)) File.Delete(path);

            var pj = ReadProjectJson(slug, dir);
            pj.Cards.RemoveAll(c => c.Type == "file" && string.Equals(c.File, filename, StringComparison.Ordinal));
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);
            return (true, null);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> AddTodoAsync(string slug, AddTodoRequest req)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);
        var clean = (req.Text ?? "").Trim();
        if (string.IsNullOrEmpty(clean)) return (false, "Todo text cannot be empty.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var pj = ReadProjectJson(slug, dir);
            var targetFile = ResolvePrimaryTodoFile(dir, pj, req.File);
            if (!IsValidTextFilename(targetFile))
                return (false, "Invalid target filename.", null);

            var filePath = Path.Combine(dir, targetFile);
            var existing = File.Exists(filePath) ? File.ReadAllText(filePath) : "";
            var updated = AppendTodoLine(existing, clean);
            WriteTextAtomic(filePath, updated);

            if (!pj.Cards.Any(c => c.Type == "file" && string.Equals(c.File, targetFile, StringComparison.Ordinal)))
            {
                pj.Cards.Insert(0, new CardEntry { Type = "file", File = targetFile });
            }
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> ToggleTodoAsync(string slug, ToggleTodoRequest req)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var pj = ReadProjectJson(slug, dir);
            var targetFile = ResolvePrimaryTodoFile(dir, pj, req.File);
            if (!IsValidTextFilename(targetFile))
                return (false, "Invalid target filename.", null);

            var filePath = Path.Combine(dir, targetFile);
            if (!File.Exists(filePath)) return (false, "Card file not found.", null);

            var existing = File.ReadAllText(filePath);
            var updated = ToggleCheckboxAtLine(existing, req.LineIndex, req.Checked);
            WriteTextAtomic(filePath, updated);

            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> SaveCoverAsync(string slug, Stream stream, string? fileName, string? contentType)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var pj = ReadProjectJson(slug, dir);
            // Delete previous cover file if extension changed so old files do not accumulate.
            if (!string.IsNullOrWhiteSpace(pj.Cover))
            {
                var oldPath = Path.Combine(dir, Path.GetFileName(pj.Cover));
                if (File.Exists(oldPath)) File.Delete(oldPath);
            }

            var ext = ImageExtensionFromUpload(fileName, contentType);
            var coverFile = $"cover{ext}";
            var targetPath = Path.Combine(dir, coverFile);
            await WriteStreamAtomicAsync(targetPath, stream);

            pj.Cover = coverFile;
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> DeleteCoverAsync(string slug)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var pj = ReadProjectJson(slug, dir);
            if (!string.IsNullOrWhiteSpace(pj.Cover))
            {
                var oldPath = Path.Combine(dir, Path.GetFileName(pj.Cover));
                if (File.Exists(oldPath)) File.Delete(oldPath);
            }

            pj.Cover = null;
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> AddPhotosAsync(
        string slug,
        IEnumerable<(Stream Stream, string? FileName, string? ContentType, string? Caption)> uploads)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var photosDir = Path.Combine(dir, "photos");
            Directory.CreateDirectory(photosDir);

            var captionsPath = Path.Combine(photosDir, "captions.json");
            var captions = ReadJson<Dictionary<string, string>>(captionsPath) ?? new Dictionary<string, string>(StringComparer.Ordinal);
            var addedCount = 0;

            foreach (var item in uploads)
            {
                var safeName = SafePhotoFilename(item.FileName, item.ContentType);
                await WriteStreamAtomicAsync(Path.Combine(photosDir, safeName), item.Stream);
                if (!string.IsNullOrWhiteSpace(item.Caption))
                    captions[safeName] = item.Caption.Trim();
                addedCount++;
            }

            if (addedCount == 0) return (false, "No image files provided.", null);

            if (captions.Count > 0)
                WriteJsonAtomic(captionsPath, captions);

            var pj = ReadProjectJson(slug, dir);
            if (!pj.Cards.Any(c => c.Type == "gallery"))
                pj.Cards.Add(new CardEntry { Type = "gallery", Dir = "photos" });
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, ProjectDetailResponse? Project)> DeletePhotoAsync(string slug, string filename)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);
        if (!IsValidImageFilename(filename)) return (false, "Invalid photo filename.", null);

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var photosDir = Path.Combine(dir, "photos");
            var path = Path.Combine(photosDir, filename);
            if (File.Exists(path)) File.Delete(path);

            var captionsPath = Path.Combine(photosDir, "captions.json");
            if (File.Exists(captionsPath))
            {
                var captions = ReadJson<Dictionary<string, string>>(captionsPath);
                if (captions is not null && captions.Remove(filename))
                    WriteJsonAtomic(captionsPath, captions);
            }

            var pj = ReadProjectJson(slug, dir);
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, ReadProjectFromDir(slug, dir, isArchived: false));
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public async Task<(bool Ok, string? Error, AiSessionItem? Session)> UpsertAiSessionAsync(string slug, UpsertAiSessionRequest req)
    {
        if (!IsValidSlug(slug)) return (false, "Invalid project slug.", null);
        var id = (req.Id ?? "").Trim();
        var title = (req.Title ?? "").Trim();
        if (string.IsNullOrEmpty(id) || string.IsNullOrEmpty(title))
            return (false, "Both id and title are required.", null);

        var status = (req.Status ?? "done").Trim().ToLowerInvariant();
        if (status is not ("running" or "input" or "done")) status = "done";

        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return (false, "Project not found.", null);

            var feedsDir = Path.Combine(dir, ".feeds");
            Directory.CreateDirectory(feedsDir);
            var aiPath = Path.Combine(feedsDir, "ai.json");
            var feed = ReadJson<AiFeed>(aiPath) ?? new AiFeed();

            var item = new AiSessionItem
            {
                Id = id,
                Title = title,
                Status = status,
                Summary = (req.Summary ?? "").Trim(),
                Agent = string.IsNullOrWhiteSpace(req.Agent) ? "Agent" : req.Agent.Trim(),
                Source = string.IsNullOrWhiteSpace(req.Source) ? "agent" : req.Source.Trim(),
                Turns = Math.Max(0, req.Turns ?? 1),
                UpdatedAt = req.UpdatedAt ?? DateTimeOffset.UtcNow,
                SessionUrl = string.IsNullOrWhiteSpace(req.SessionUrl) ? null : req.SessionUrl.Trim()
            };

            feed.Sessions.RemoveAll(s => string.Equals(s.Id, id, StringComparison.Ordinal));
            feed.Sessions.Add(item);
            feed.Sessions = feed.Sessions
                .OrderByDescending(s => s.UpdatedAt)
                .Take(20)
                .ToList();

            WriteJsonAtomic(aiPath, feed);

            var pj = ReadProjectJson(slug, dir);
            if (!pj.Cards.Any(c => c.Type == "ai"))
                pj.Cards.Add(new CardEntry { Type = "ai", Limit = 6 });
            pj.UpdatedAt = DateTimeOffset.UtcNow;
            WriteJsonAtomic(Path.Combine(dir, "project.json"), pj);

            return (true, null, item);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    public GithubFeed? ReadGithubFeed(string slug)
    {
        if (!IsValidSlug(slug)) return null;
        var dir = FindProjectDir(slug);
        if (dir is null) return null;
        return ReadJson<GithubFeed>(Path.Combine(dir, ".feeds", "github.json"));
    }

    public async Task WriteGithubFeedAsync(string slug, GithubFeed feed)
    {
        if (!IsValidSlug(slug)) return;
        await _writeLock.WaitAsync();
        try
        {
            var dir = Path.Combine(ProjectsDir, slug);
            if (!Directory.Exists(dir)) return;
            var feedsDir = Path.Combine(dir, ".feeds");
            Directory.CreateDirectory(feedsDir);
            WriteJsonAtomic(Path.Combine(feedsDir, "github.json"), feed);
        }
        finally
        {
            _writeLock.Release();
        }
    }

    // --- Helpers ---

    private string? FindProjectDir(string slug)
    {
        var active = Path.Combine(ProjectsDir, slug);
        if (Directory.Exists(active)) return active;
        var arch = Path.Combine(ArchiveDir, slug);
        if (Directory.Exists(arch)) return arch;
        return null;
    }

    private ProjectJson ReadProjectJson(string slug, string dir)
    {
        var pj = ReadJson<ProjectJson>(Path.Combine(dir, "project.json")) ?? new ProjectJson();
        if (string.IsNullOrWhiteSpace(pj.Title)) pj.Title = slug;
        if (string.IsNullOrWhiteSpace(pj.Accent)) pj.Accent = "#6699CC";
        pj.Cards ??= [];
        return pj;
    }

    private static void EnsureStandardCards(ProjectJson pj)
    {
        if (!pj.Cards.Any(c => c.Type == "commits")) pj.Cards.Add(new CardEntry { Type = "commits" });
        if (!pj.Cards.Any(c => c.Type == "prs")) pj.Cards.Add(new CardEntry { Type = "prs" });
        if (!pj.Cards.Any(c => c.Type == "issues")) pj.Cards.Add(new CardEntry { Type = "issues" });
        if (!pj.Cards.Any(c => c.Type == "ai")) pj.Cards.Add(new CardEntry { Type = "ai", Limit = 6 });
        if (!pj.Cards.Any(c => c.Type == "gallery")) pj.Cards.Add(new CardEntry { Type = "gallery", Dir = "photos" });
    }

    private ProjectDetailResponse ReadProjectFromDir(string slug, string dir, bool isArchived)
    {
        var pj = ReadProjectJson(slug, dir);
        var updatedAt = pj.UpdatedAt ?? new DateTimeOffset(Directory.GetLastWriteTimeUtc(dir), TimeSpan.Zero);

        // Build hydrated cards list while respecting declared order in project.json and
        // appending any drop-in text files created directly on disk.
        var cards = new List<HydratedCardResponse>();
        var seenFiles = new HashSet<string>(StringComparer.Ordinal);
        var seenKinds = new HashSet<string>(StringComparer.Ordinal);

        foreach (var entry in pj.Cards)
        {
            if (entry.Type == "file" && !string.IsNullOrWhiteSpace(entry.File) && IsValidTextFilename(entry.File))
            {
                if (!seenFiles.Add(entry.File)) continue;
                var fp = Path.Combine(dir, entry.File);
                var content = File.Exists(fp) ? File.ReadAllText(fp) : "";
                if (File.Exists(fp))
                {
                    var mtime = new DateTimeOffset(File.GetLastWriteTimeUtc(fp), TimeSpan.Zero);
                    if (mtime > updatedAt) updatedAt = mtime;
                }
                cards.Add(new HydratedCardResponse
                {
                    Id = $"file:{entry.File}",
                    Type = "file",
                    File = entry.File,
                    Format = Path.GetExtension(entry.File).TrimStart('.').ToLowerInvariant(),
                    Content = content
                });
            }
            else if (entry.Type is "commits" or "prs" or "issues" or "ai" or "gallery")
            {
                if (!seenKinds.Add(entry.Type)) continue;
                cards.Add(new HydratedCardResponse
                {
                    Id = entry.Type,
                    Type = entry.Type,
                    Dir = entry.Type == "gallery" ? (entry.Dir ?? "photos") : null,
                    Limit = entry.Limit
                });
            }
        }

        // Discover any drop-in text files not explicitly listed in project.json.
        foreach (var filePath in Directory.EnumerateFiles(dir).OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
        {
            var fname = Path.GetFileName(filePath);
            if (!IsValidTextFilename(fname) || !seenFiles.Add(fname)) continue;
            var content = File.ReadAllText(filePath);
            var mtime = new DateTimeOffset(File.GetLastWriteTimeUtc(filePath), TimeSpan.Zero);
            if (mtime > updatedAt) updatedAt = mtime;
            cards.Add(new HydratedCardResponse
            {
                Id = $"file:{fname}",
                Type = "file",
                File = fname,
                Format = Path.GetExtension(fname).TrimStart('.').ToLowerInvariant(),
                Content = content
            });
        }

        // Ensure feed/gallery card slots exist so feeds appear without needing manual project.json edits.
        foreach (var kind in new[] { "commits", "prs", "issues", "ai", "gallery" })
        {
            if (seenKinds.Add(kind))
            {
                cards.Add(new HydratedCardResponse
                {
                    Id = kind,
                    Type = kind,
                    Dir = kind == "gallery" ? "photos" : null
                });
            }
        }

        // Resolve cover URL with mtime cache-buster.
        string? coverUrl = null;
        if (!string.IsNullOrWhiteSpace(pj.Cover))
        {
            var coverName = Path.GetFileName(pj.Cover);
            var coverPath = Path.Combine(dir, coverName);
            if (File.Exists(coverPath))
            {
                var ticks = File.GetLastWriteTimeUtc(coverPath).Ticks;
                coverUrl = $"/api/projects/{Uri.EscapeDataString(slug)}/media/{Uri.EscapeDataString(coverName)}?v={ticks}";
            }
        }

        // Load feeds
        var ghFeed = ReadJson<GithubFeed>(Path.Combine(dir, ".feeds", "github.json"));
        var aiFeed = ReadJson<AiFeed>(Path.Combine(dir, ".feeds", "ai.json"));
        var aiLimit = pj.Cards.FirstOrDefault(c => c.Type == "ai")?.Limit ?? 6;
        var aiSessions = (aiFeed?.Sessions ?? [])
            .OrderByDescending(s => s.UpdatedAt)
            .Take(Math.Max(1, aiLimit))
            .ToList();

        // Load photos from gallery dir
        var galleryDirName = pj.Cards.FirstOrDefault(c => c.Type == "gallery")?.Dir ?? "photos";
        var photosDir = Path.Combine(dir, galleryDirName);
        var photos = new List<PhotoItemResponse>();
        if (Directory.Exists(photosDir))
        {
            var captions = ReadJson<Dictionary<string, string>>(Path.Combine(photosDir, "captions.json"))
                ?? new Dictionary<string, string>(StringComparer.Ordinal);
            foreach (var imgPath in Directory.EnumerateFiles(photosDir).OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
            {
                var fname = Path.GetFileName(imgPath);
                if (!IsValidImageFilename(fname)) continue;
                var ticks = File.GetLastWriteTimeUtc(imgPath).Ticks;
                var label = PrettifyPhotoLabel(fname);
                captions.TryGetValue(fname, out var cap);
                photos.Add(new PhotoItemResponse
                {
                    Filename = fname,
                    Label = label,
                    Caption = cap ?? label,
                    Url = $"/api/projects/{Uri.EscapeDataString(slug)}/media/{Uri.EscapeDataString(galleryDirName)}/{Uri.EscapeDataString(fname)}?v={ticks}"
                });
            }
        }

        return new ProjectDetailResponse
        {
            Slug = slug,
            Title = pj.Title,
            Accent = pj.Accent,
            CoverUrl = coverUrl,
            ShelfNote = pj.ShelfNote ?? "",
            Github = string.IsNullOrWhiteSpace(pj.Github) ? null : pj.Github,
            UpdatedAt = updatedAt,
            Archive = isArchived ? (pj.Archive ?? new ArchiveRecord { State = "finished" }) : pj.Archive,
            Cards = cards,
            GithubFeed = string.IsNullOrWhiteSpace(pj.Github) ? null : ghFeed,
            AiSessions = aiSessions,
            Photos = photos
        };
    }

    private static string ResolvePrimaryTodoFile(string dir, ProjectJson pj, string? requestedFile)
    {
        if (!string.IsNullOrWhiteSpace(requestedFile)) return requestedFile.Trim();
        var firstFile = pj.Cards.FirstOrDefault(c => c.Type == "file" && !string.IsNullOrWhiteSpace(c.File))?.File;
        if (!string.IsNullOrWhiteSpace(firstFile)) return firstFile;
        if (File.Exists(Path.Combine(dir, "notes.txt"))) return "notes.txt";
        var anyText = Directory.EnumerateFiles(dir).Select(Path.GetFileName).FirstOrDefault(IsValidTextFilename);
        return anyText ?? "notes.txt";
    }

    public static int CountOpenTodos(string text) => OpenTodoRegex().Matches(text).Count;

    public static string AppendTodoLine(string raw, string todoText)
    {
        var clean = todoText.Trim();
        if (string.IsNullOrEmpty(clean)) return raw;
        var normalized = (raw ?? "").Replace("\r\n", "\n");
        var lines = normalized.Length == 0 ? new List<string>() : normalized.Split('\n').ToList();
        var newLine = $"- [ ] {clean}";

        var lastOpenIdx = -1;
        var firstDoneIdx = -1;
        for (var i = 0; i < lines.Count; i++)
        {
            var t = lines[i].Trim();
            if (OpenTodoLineRegex().IsMatch(t)) lastOpenIdx = i;
            else if (firstDoneIdx == -1 && DoneTodoLineRegex().IsMatch(t)) firstDoneIdx = i;
        }

        if (lastOpenIdx >= 0)
            lines.Insert(lastOpenIdx + 1, newLine);
        else if (firstDoneIdx >= 0)
            lines.Insert(firstDoneIdx, newLine);
        else if (lines.Count > 0 && !string.IsNullOrWhiteSpace(lines[^1]))
            lines.Add(newLine);
        else if (lines.Count > 0)
            lines.Insert(Math.Max(0, lines.Count - 1), newLine);
        else
            lines.Add(newLine);

        return string.Join('\n', lines);
    }

    public static string ToggleCheckboxAtLine(string raw, int lineIndex, bool? forceChecked)
    {
        var normalized = (raw ?? "").Replace("\r\n", "\n");
        var lines = normalized.Split('\n');
        if (lineIndex < 0 || lineIndex >= lines.Length) return raw ?? "";

        var line = lines[lineIndex];
        var isOpen = line.Contains("[ ]", StringComparison.Ordinal);
        var isDone = line.Contains("[x]", StringComparison.OrdinalIgnoreCase);
        if (!isOpen && !isDone) return raw ?? "";

        var targetChecked = forceChecked ?? isOpen;
        lines[lineIndex] = targetChecked
            ? CheckboxBracketRegex().Replace(line, "[x]", 1)
            : CheckboxBracketRegex().Replace(line, "[ ]", 1);

        return string.Join('\n', lines);
    }

    private static string PrettifyPhotoLabel(string filename)
    {
        var stem = Path.GetFileNameWithoutExtension(filename);
        // Strip leading timestamp prefix added by uploader (yyyyMMdd-HHmmss-) or numeric sort prefix (01-).
        stem = LeadingStampRegex().Replace(stem, "");
        stem = TrailingHashRegex().Replace(stem, "");
        stem = stem.Replace('-', ' ').Replace('_', ' ').Trim();
        return string.IsNullOrEmpty(stem) ? "Photo" : char.ToUpperInvariant(stem[0]) + stem[1..];
    }

    private static T? ReadJson<T>(string path)
    {
        if (!File.Exists(path)) return default;
        try
        {
            var raw = File.ReadAllText(path);
            return JsonSerializer.Deserialize<T>(raw, BoardJson.ReadOptions);
        }
        catch
        {
            return default;
        }
    }

    private static void WriteJsonAtomic<T>(string path, T value)
    {
        var json = JsonSerializer.Serialize(value, BoardJson.DiskOptions);
        WriteTextAtomic(path, json);
    }

    private static void WriteTextAtomic(string path, string content)
    {
        var dir = Path.GetDirectoryName(path)!;
        Directory.CreateDirectory(dir);
        var tmp = Path.Combine(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp");
        try
        {
            File.WriteAllText(tmp, content);
            File.Move(tmp, path, overwrite: true);
        }
        catch
        {
            try { if (File.Exists(tmp)) File.Delete(tmp); } catch { }
            throw;
        }
    }

    private static async Task WriteStreamAtomicAsync(string path, Stream source)
    {
        var dir = Path.GetDirectoryName(path)!;
        Directory.CreateDirectory(dir);
        var tmp = Path.Combine(dir, $".{Path.GetFileName(path)}.{Guid.NewGuid():N}.tmp");
        try
        {
            await using (var fs = new FileStream(tmp, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true))
            {
                await source.CopyToAsync(fs);
            }
            File.Move(tmp, path, overwrite: true);
        }
        catch
        {
            try { if (File.Exists(tmp)) File.Delete(tmp); } catch { }
            throw;
        }
    }

    [GeneratedRegex("[^a-z0-9-]+")]
    private static partial Regex SlugBadCharsRegex();

    [GeneratedRegex("-{2,}")]
    private static partial Regex MultiHyphenRegex();

    [GeneratedRegex("^[a-z0-9]+(?:-[a-z0-9]+)*$")]
    private static partial Regex ValidSlugRegex();

    [GeneratedRegex("^[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$")]
    private static partial Regex SafeFilenameRegex();

    [GeneratedRegex(@"^[-*]\s+\[ \]", RegexOptions.Multiline)]
    private static partial Regex OpenTodoRegex();

    [GeneratedRegex(@"^[-*]\s+\[ \]\s+")]
    private static partial Regex OpenTodoLineRegex();

    [GeneratedRegex(@"^[-*]\s+\[[xX]\]\s+")]
    private static partial Regex DoneTodoLineRegex();

    [GeneratedRegex(@"\[[ xX]\]")]
    private static partial Regex CheckboxBracketRegex();

    [GeneratedRegex(@"^(?:\d{8}-\d{6}-|\d{1,3}[-_])")]
    private static partial Regex LeadingStampRegex();

    [GeneratedRegex(@"-[a-f0-9]{4}$")]
    private static partial Regex TrailingHashRegex();
}
