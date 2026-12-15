using System.Text.Json.Serialization;

namespace ProjectBoard.Models;

// Shared JSON serialization options used across disk persistence and HTTP API responses.
public static class BoardJson
{
    public static readonly System.Text.Json.JsonSerializerOptions DiskOptions = new()
    {
        PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase,
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull
    };

    public static readonly System.Text.Json.JsonSerializerOptions ReadOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        ReadCommentHandling = System.Text.Json.JsonCommentHandling.Skip,
        AllowTrailingCommas = true
    };
}

// _board/workspaces.json
public sealed class WorkspacesFile
{
    public List<WorkspaceRecord> Workspaces { get; set; } = [];
}

public sealed class WorkspaceRecord
{
    public string Id { get; set; } = "";
    public string Short { get; set; } = "";
    public string Name { get; set; } = "";
    public string Accent { get; set; } = "#F9AE58";
    public bool AutoIncludeNew { get; set; }
    public List<string> Projects { get; set; } = [];
    public List<string> Shelved { get; set; } = [];
}

// _board/projects/<slug>/project.json and _board/archive/<slug>/project.json
public sealed class ProjectJson
{
    public string Title { get; set; } = "";
    public string Accent { get; set; } = "#6699CC";
    public string? Cover { get; set; }
    public string ShelfNote { get; set; } = "";
    public string? Github { get; set; }
    public ArchiveRecord? Archive { get; set; }
    public List<CardEntry> Cards { get; set; } = [];
    public DateTimeOffset? UpdatedAt { get; set; }
}

public sealed class ArchiveRecord
{
    // "finished" or "cancelled"
    public string State { get; set; } = "finished";
    public string ClosedAt { get; set; } = "";
    public string Summary { get; set; } = "";
}

public sealed class CardEntry
{
    // "file" | "commits" | "prs" | "issues" | "ai" | "gallery"
    public string Type { get; set; } = "file";
    public string? File { get; set; }
    public string? Dir { get; set; }
    public int? Limit { get; set; }
    public string? VrttiId { get; set; }
}

// _board/projects/<slug>/.feeds/github.json
public sealed class GithubFeed
{
    public string Repo { get; set; } = "";
    public string Branch { get; set; } = "main";
    public DateTimeOffset? FetchedAt { get; set; }
    public string? Error { get; set; }
    public GithubEtags? Etags { get; set; }
    public List<GithubCommitItem> Commits { get; set; } = [];
    public List<GithubPrItem> Prs { get; set; } = [];
    public List<GithubIssueItem> Issues { get; set; } = [];
}

public sealed class GithubEtags
{
    public string? Repo { get; set; }
    public string? Commits { get; set; }
    public string? OpenPrs { get; set; }
    public string? ClosedPrs { get; set; }
    public string? Issues { get; set; }
}

public sealed class GithubCommitItem
{
    public string Sha { get; set; } = "";
    public string Msg { get; set; } = "";
    public DateTimeOffset? CommittedAt { get; set; }
    public string? Url { get; set; }
}

public sealed class GithubPrItem
{
    public int Num { get; set; }
    public string Title { get; set; } = "";
    // "open" | "draft" | "merged"
    public string State { get; set; } = "open";
    public int? Plus { get; set; }
    public int? Minus { get; set; }
    public string? Ci { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
    public string? Url { get; set; }
}

public sealed class GithubIssueItem
{
    public int Num { get; set; }
    public string Title { get; set; } = "";
    public bool Pinned { get; set; }
    public string Label { get; set; } = "";
    public DateTimeOffset? CreatedAt { get; set; }
    public string? Url { get; set; }
}

// _board/projects/<slug>/.feeds/ai.json
public sealed class AiFeed
{
    public List<AiSessionItem> Sessions { get; set; } = [];
}

public sealed class AiSessionItem
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    // "running" | "input" | "done"
    public string Status { get; set; } = "done";
    public string Summary { get; set; } = "";
    public string Agent { get; set; } = "";
    public string Source { get; set; } = "agent";
    public int Turns { get; set; }
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;
    public string? SessionUrl { get; set; }
}

// Hydrated API response models
public sealed class BoardSnapshotResponse
{
    public List<WorkspaceRecord> Workspaces { get; set; } = [];
    public Dictionary<string, ProjectDetailResponse> Projects { get; set; } = new(StringComparer.Ordinal);
    public List<ArchivedSummaryResponse> Archived { get; set; } = [];
}

public sealed class ProjectDetailResponse
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string Accent { get; set; } = "#6699CC";
    public string? CoverUrl { get; set; }
    public string ShelfNote { get; set; } = "";
    public string? Github { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public ArchiveRecord? Archive { get; set; }
    public List<HydratedCardResponse> Cards { get; set; } = [];
    public GithubFeed? GithubFeed { get; set; }
    public List<AiSessionItem> AiSessions { get; set; } = [];
    public List<PhotoItemResponse> Photos { get; set; } = [];
}

public sealed class HydratedCardResponse
{
    public string Id { get; set; } = "";
    // "file" | "commits" | "prs" | "issues" | "ai" | "gallery"
    public string Type { get; set; } = "file";
    public string? File { get; set; }
    public string? Format { get; set; }
    public string? Content { get; set; }
    public string? Dir { get; set; }
    public int? Limit { get; set; }
}

public sealed class PhotoItemResponse
{
    public string Filename { get; set; } = "";
    public string Label { get; set; } = "";
    public string Caption { get; set; } = "";
    public string Url { get; set; } = "";
}

public sealed class ArchivedSummaryResponse
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string Accent { get; set; } = "#6699CC";
    public string? CoverUrl { get; set; }
    public ArchiveRecord Archive { get; set; } = new();
    public string SearchText { get; set; } = "";
}

public sealed class ProjectIndexItemResponse
{
    public string Slug { get; set; } = "";
    public string Title { get; set; } = "";
    public string Accent { get; set; } = "#6699CC";
    public string ShelfNote { get; set; } = "";
    public string? Github { get; set; }
    public List<string> Workspaces { get; set; } = [];
    public int OpenTodos { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public ArchiveRecord? Archive { get; set; }
}

// Request payloads
public sealed class LoginRequest
{
    public string Token { get; set; } = "";
}

public sealed class CreateWorkspaceRequest
{
    public string? Id { get; set; }
    public string? Short { get; set; }
    public string Name { get; set; } = "";
    public string? Accent { get; set; }
    public bool AutoIncludeNew { get; set; }
    public List<string>? Projects { get; set; }
}

public sealed class PatchWorkspaceRequest
{
    public string? Short { get; set; }
    public string? Name { get; set; }
    public string? Accent { get; set; }
    public bool? AutoIncludeNew { get; set; }
    public List<string>? Projects { get; set; }
    public List<string>? Shelved { get; set; }
}

public sealed class CreateProjectRequest
{
    public string? Slug { get; set; }
    public string Title { get; set; } = "";
    public string? Accent { get; set; }
    public string? ShelfNote { get; set; }
    public string? Github { get; set; }
    public List<string>? Workspaces { get; set; }
    public string? InitialNotes { get; set; }
}

public sealed class PatchProjectRequest
{
    public string? Title { get; set; }
    public string? Slug { get; set; }
    public string? Accent { get; set; }
    public string? ShelfNote { get; set; }
    // Presence of the property matters so callers can explicitly clear github with "" while omitting it leaves it unchanged.
    public string? Github { get; set; }
    public bool ClearGithub { get; set; }
    public List<CardEntry>? Cards { get; set; }
    public List<string>? Workspaces { get; set; }
}

public sealed class ArchiveProjectRequest
{
    // "finished" | "cancelled"
    public string State { get; set; } = "finished";
    public string? Summary { get; set; }
}

public sealed class AddTodoRequest
{
    public string Text { get; set; } = "";
    public string? File { get; set; }
}

public sealed class ToggleTodoRequest
{
    public string? File { get; set; }
    public int LineIndex { get; set; }
    public bool? Checked { get; set; }
}

public sealed class UpsertAiSessionRequest
{
    public string Id { get; set; } = "";
    public string Title { get; set; } = "";
    public string? Status { get; set; }
    public string? Summary { get; set; }
    public string? Agent { get; set; }
    public string? Source { get; set; }
    public int? Turns { get; set; }
    public DateTimeOffset? UpdatedAt { get; set; }
    public string? SessionUrl { get; set; }
}
