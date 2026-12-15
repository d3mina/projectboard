using System.Net;
using System.Net.Http.Headers;
using System.Text.Json;
using ProjectBoard.Models;

namespace ProjectBoard.Services;

// Pulls public repository commits, open + recently merged PRs, and open issues via the
// GitHub REST API without requiring a token. Uses per-endpoint ETag caching so unchanged
// repos return 304 Not Modified without consuming the 60 req/hr unauthenticated quota.
// If GITHUB_TOKEN is configured in the environment, it is sent automatically for higher limits.
public sealed class GitHubFeedService
{
    private readonly IHttpClientFactory _httpFactory;
    private readonly BoardStore _store;
    private readonly ILogger<GitHubFeedService> _logger;
    private readonly string? _token;

    public GitHubFeedService(
        IHttpClientFactory httpFactory,
        BoardStore store,
        ILogger<GitHubFeedService> logger)
    {
        _httpFactory = httpFactory;
        _store = store;
        _logger = logger;
        var rawToken = Environment.GetEnvironmentVariable("GITHUB_TOKEN")?.Trim();
        _token = string.IsNullOrEmpty(rawToken) ? null : rawToken;
    }

    public async Task<GithubFeed?> RefreshProjectAsync(string slug, CancellationToken ct = default)
    {
        var proj = _store.ReadProject(slug);
        if (proj is null || string.IsNullOrWhiteSpace(proj.Github))
            return null;

        var repo = BoardStore.NormalizeGithubRepo(proj.Github);
        if (string.IsNullOrEmpty(repo)) return null;

        var existing = _store.ReadGithubFeed(slug);
        if (existing is null || !string.Equals(existing.Repo, repo, StringComparison.OrdinalIgnoreCase))
        {
            existing = new GithubFeed { Repo = repo, Branch = "main", Etags = new GithubEtags() };
        }
        existing.Etags ??= new GithubEtags();

        var client = CreateClient();
        string? firstError = null;

        // 1. Repository metadata (default branch)
        var (repoStatus, repoJson, repoEtag, repoErr) = await GetJsonAsync(
            client, $"https://api.github.com/repos/{repo}", existing.Etags.Repo, ct);
        if (repoErr is not null) firstError ??= repoErr;
        else if (repoStatus == HttpStatusCode.OK && repoJson is not null)
        {
            existing.Etags.Repo = repoEtag;
            if (repoJson.RootElement.TryGetProperty("default_branch", out var br) && br.ValueKind == JsonValueKind.String)
                existing.Branch = br.GetString() ?? existing.Branch;
            repoJson.Dispose();
        }

        // If the repository itself returned 404/403 (private or rate-limited), skip remaining calls.
        if (repoStatus is HttpStatusCode.NotFound or HttpStatusCode.Forbidden)
        {
            existing.FetchedAt = DateTimeOffset.UtcNow;
            existing.Error = firstError;
            await _store.WriteGithubFeedAsync(slug, existing);
            return existing;
        }

        // 2. Latest 6 commits on default branch
        var (cmStatus, cmJson, cmEtag, cmErr) = await GetJsonAsync(
            client, $"https://api.github.com/repos/{repo}/commits?per_page=6", existing.Etags.Commits, ct);
        if (cmErr is not null) firstError ??= cmErr;
        else if (cmStatus == HttpStatusCode.OK && cmJson is not null)
        {
            existing.Etags.Commits = cmEtag;
            var commits = new List<GithubCommitItem>();
            if (cmJson.RootElement.ValueKind == JsonValueKind.Array)
            {
                foreach (var el in cmJson.RootElement.EnumerateArray())
                {
                    var fullSha = el.TryGetProperty("sha", out var s) ? s.GetString() ?? "" : "";
                    var shortSha = fullSha.Length > 7 ? fullSha[..7] : fullSha;
                    var msg = "";
                    DateTimeOffset? date = null;
                    if (el.TryGetProperty("commit", out var cObj) && cObj.ValueKind == JsonValueKind.Object)
                    {
                        if (cObj.TryGetProperty("message", out var m) && m.ValueKind == JsonValueKind.String)
                        {
                            var rawMsg = m.GetString() ?? "";
                            var nl = rawMsg.IndexOf('\n');
                            msg = (nl >= 0 ? rawMsg[..nl] : rawMsg).Trim();
                        }
                        if (cObj.TryGetProperty("author", out var aObj) &&
                            aObj.TryGetProperty("date", out var dProp) &&
                            DateTimeOffset.TryParse(dProp.GetString(), out var parsedDate))
                        {
                            date = parsedDate;
                        }
                    }
                    var url = el.TryGetProperty("html_url", out var u) ? u.GetString() : null;
                    commits.Add(new GithubCommitItem
                    {
                        Sha = shortSha,
                        Msg = msg,
                        CommittedAt = date,
                        Url = url
                    });
                }
            }
            existing.Commits = commits;
            cmJson.Dispose();
        }

        // 3. Open PRs
        var openPrs = existing.Prs.Where(p => p.State != "merged").ToList();
        var (opStatus, opJson, opEtag, opErr) = await GetJsonAsync(
            client, $"https://api.github.com/repos/{repo}/pulls?state=open&per_page=10", existing.Etags.OpenPrs, ct);
        if (opErr is not null) firstError ??= opErr;
        else if (opStatus == HttpStatusCode.OK && opJson is not null)
        {
            existing.Etags.OpenPrs = opEtag;
            openPrs = [];
            if (opJson.RootElement.ValueKind == JsonValueKind.Array)
            {
                foreach (var el in opJson.RootElement.EnumerateArray())
                {
                    var isDraft = el.TryGetProperty("draft", out var dr) && dr.ValueKind == JsonValueKind.True;
                    openPrs.Add(new GithubPrItem
                    {
                        Num = el.TryGetProperty("number", out var n) ? n.GetInt32() : 0,
                        Title = el.TryGetProperty("title", out var t) ? t.GetString() ?? "" : "",
                        State = isDraft ? "draft" : "open",
                        UpdatedAt = TryParseDate(el, "updated_at"),
                        Url = el.TryGetProperty("html_url", out var u) ? u.GetString() : null
                    });
                }
            }
            opJson.Dispose();
        }

        // 4. Recently merged PRs (top 3)
        var mergedPrs = existing.Prs.Where(p => p.State == "merged").ToList();
        var (clStatus, clJson, clEtag, clErr) = await GetJsonAsync(
            client, $"https://api.github.com/repos/{repo}/pulls?state=closed&sort=updated&direction=desc&per_page=10", existing.Etags.ClosedPrs, ct);
        if (clErr is not null) firstError ??= clErr;
        else if (clStatus == HttpStatusCode.OK && clJson is not null)
        {
            existing.Etags.ClosedPrs = clEtag;
            mergedPrs = [];
            if (clJson.RootElement.ValueKind == JsonValueKind.Array)
            {
                foreach (var el in clJson.RootElement.EnumerateArray())
                {
                    if (!el.TryGetProperty("merged_at", out var ma) || ma.ValueKind != JsonValueKind.String)
                        continue;
                    if (!DateTimeOffset.TryParse(ma.GetString(), out var mergedAt))
                        continue;
                    mergedPrs.Add(new GithubPrItem
                    {
                        Num = el.TryGetProperty("number", out var n) ? n.GetInt32() : 0,
                        Title = el.TryGetProperty("title", out var t) ? t.GetString() ?? "" : "",
                        State = "merged",
                        UpdatedAt = mergedAt,
                        Url = el.TryGetProperty("html_url", out var u) ? u.GetString() : null
                    });
                    if (mergedPrs.Count >= 3) break;
                }
            }
            clJson.Dispose();
        }

        existing.Prs = [.. openPrs, .. mergedPrs];

        // 5. Open issues (excluding PRs, which GitHub's issues endpoint also returns)
        var (isStatus, isJson, isEtag, isErr) = await GetJsonAsync(
            client, $"https://api.github.com/repos/{repo}/issues?state=open&per_page=20", existing.Etags.Issues, ct);
        if (isErr is not null) firstError ??= isErr;
        else if (isStatus == HttpStatusCode.OK && isJson is not null)
        {
            existing.Etags.Issues = isEtag;
            var issues = new List<GithubIssueItem>();
            if (isJson.RootElement.ValueKind == JsonValueKind.Array)
            {
                foreach (var el in isJson.RootElement.EnumerateArray())
                {
                    if (el.TryGetProperty("pull_request", out _)) continue;
                    var firstLabel = "";
                    if (el.TryGetProperty("labels", out var labels) && labels.ValueKind == JsonValueKind.Array)
                    {
                        foreach (var l in labels.EnumerateArray())
                        {
                            if (l.TryGetProperty("name", out var ln) && ln.ValueKind == JsonValueKind.String)
                            {
                                firstLabel = ln.GetString() ?? "";
                                break;
                            }
                        }
                    }
                    issues.Add(new GithubIssueItem
                    {
                        Num = el.TryGetProperty("number", out var n) ? n.GetInt32() : 0,
                        Title = el.TryGetProperty("title", out var t) ? t.GetString() ?? "" : "",
                        Pinned = false,
                        Label = firstLabel,
                        CreatedAt = TryParseDate(el, "created_at"),
                        Url = el.TryGetProperty("html_url", out var u) ? u.GetString() : null
                    });
                }
            }
            existing.Issues = issues;
            isJson.Dispose();
        }

        existing.FetchedAt = DateTimeOffset.UtcNow;
        existing.Error = firstError;
        await _store.WriteGithubFeedAsync(slug, existing);
        return existing;
    }

    private HttpClient CreateClient()
    {
        var client = _httpFactory.CreateClient("github");
        client.DefaultRequestHeaders.UserAgent.Clear();
        client.DefaultRequestHeaders.UserAgent.ParseAdd("ProjectBoard/1.0");
        client.DefaultRequestHeaders.Accept.Clear();
        client.DefaultRequestHeaders.Accept.ParseAdd("application/vnd.github+json");
        client.DefaultRequestHeaders.TryAddWithoutValidation("X-GitHub-Api-Version", "2022-11-28");
        if (_token is not null)
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", _token);
        return client;
    }

    private async Task<(HttpStatusCode Status, JsonDocument? Doc, string? Etag, string? Error)> GetJsonAsync(
        HttpClient client, string url, string? etag, CancellationToken ct)
    {
        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Get, url);
            if (!string.IsNullOrWhiteSpace(etag))
                req.Headers.TryAddWithoutValidation("If-None-Match", etag);

            using var resp = await client.SendAsync(req, ct);
            if (resp.StatusCode == HttpStatusCode.NotModified)
                return (HttpStatusCode.NotModified, null, etag, null);

            if (resp.StatusCode == HttpStatusCode.NotFound)
                return (HttpStatusCode.NotFound, null, null, "Repo not found or private (add GITHUB_TOKEN for private repos).");

            if (resp.StatusCode == HttpStatusCode.Forbidden)
                return (HttpStatusCode.Forbidden, null, null, "GitHub API rate limit reached (will retry later).");

            if (!resp.IsSuccessStatusCode)
                return (resp.StatusCode, null, null, $"GitHub returned {(int)resp.StatusCode}.");

            var newEtag = resp.Headers.ETag?.Tag;
            await using var stream = await resp.Content.ReadAsStreamAsync(ct);
            var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            return (HttpStatusCode.OK, doc, newEtag ?? etag, null);
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException)
        {
            _logger.LogWarning(ex, "GitHub fetch failed for {Url}", url);
            return (HttpStatusCode.ServiceUnavailable, null, etag, "GitHub unreachable right now.");
        }
    }

    private static DateTimeOffset? TryParseDate(JsonElement el, string prop)
    {
        if (el.TryGetProperty(prop, out var d) && d.ValueKind == JsonValueKind.String &&
            DateTimeOffset.TryParse(d.GetString(), out var dt))
            return dt;
        return null;
    }
}

// Periodically refreshes GitHub feeds for active projects that have a github repo configured.
public sealed class GitHubPollingWorker : BackgroundService
{
    private readonly BoardStore _store;
    private readonly GitHubFeedService _github;
    private readonly ILogger<GitHubPollingWorker> _logger;
    private readonly TimeSpan _interval;

    public GitHubPollingWorker(BoardStore store, GitHubFeedService github, ILogger<GitHubPollingWorker> logger)
    {
        _store = store;
        _github = github;
        _logger = logger;
        var minsRaw = Environment.GetEnvironmentVariable("PROJECTBOARD_GITHUB_POLL_MINUTES");
        var mins = int.TryParse(minsRaw, out var parsed) && parsed >= 2 ? parsed : 15;
        _interval = TimeSpan.FromMinutes(mins);
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Delay initial poll briefly so server startup stays instantaneous.
        try { await Task.Delay(TimeSpan.FromSeconds(8), stoppingToken); }
        catch (OperationCanceledException) { return; }

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var projects = _store.ListActiveGithubProjects();
                foreach (var (slug, _) in projects)
                {
                    if (stoppingToken.IsCancellationRequested) break;
                    await _github.RefreshProjectAsync(slug, stoppingToken);
                    // Small stagger between repos so we stay polite on public GitHub API limits.
                    await Task.Delay(TimeSpan.FromSeconds(1), stoppingToken);
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Background GitHub poll cycle failed.");
            }

            try { await Task.Delay(_interval, stoppingToken); }
            catch (OperationCanceledException) { break; }
        }
    }
}
