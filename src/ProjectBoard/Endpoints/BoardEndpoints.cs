using System.Text;
using System.Text.Json;
using ProjectBoard.Auth;
using ProjectBoard.Models;
using ProjectBoard.Services;

namespace ProjectBoard.Endpoints;

public static class BoardEndpoints
{
    private const long MaxUploadBytes = 15 * 1024 * 1024;

    public static void MapBoardEndpoints(this WebApplication app)
    {
        // Health check (unauthenticated for Docker/Caddy probes)
        app.MapGet("/api/health", () => Results.Ok(new { ok = true, service = "projectboard" }));

        // Auth endpoints
        app.MapGet("/api/auth/status", (HttpContext ctx, TokenAuthService auth) =>
            Results.Ok(new
            {
                authRequired = auth.AuthRequired,
                authenticated = auth.IsAuthenticated(ctx)
            }));

        app.MapPost("/api/auth/login", (HttpContext ctx, LoginRequest req, TokenAuthService auth) =>
        {
            if (!auth.AuthRequired)
                return Results.Ok(new { ok = true, authRequired = false });

            if (!auth.ValidateRawToken(req.Token))
                return Results.Json(new { error = "Invalid token." }, statusCode: StatusCodes.Status401Unauthorized);

            auth.SetSessionCookie(ctx);
            return Results.Ok(new { ok = true, authRequired = true });
        });

        app.MapPost("/api/auth/logout", (HttpContext ctx, TokenAuthService auth) =>
        {
            auth.ClearSessionCookie(ctx);
            return Results.Ok(new { ok = true });
        });

        // Board overview & agent self-discovery
        app.MapGet("/api/board", (BoardStore store) => Results.Ok(store.ReadBoardSnapshot()));

        app.MapGet("/api/llms.txt", (BoardStore store) =>
        {
            var snap = store.ReadBoardSnapshot();
            var sb = new StringBuilder();
            sb.AppendLine("# ProjectBoard API Cheat Sheet");
            sb.AppendLine();
            sb.AppendLine("Auth: Pass `Authorization: Bearer <PROJECTBOARD_TOKEN>` on all `/api/*` requests.");
            sb.AppendLine();
            sb.AppendLine("## Current Workspaces");
            foreach (var w in snap.Workspaces)
            {
                sb.AppendLine($"- `{w.Id}` ({w.Short}): {w.Name} (projects: {string.Join(", ", w.Projects)})");
            }
            sb.AppendLine();
            sb.AppendLine("## Active Projects");
            if (snap.Projects.Count == 0)
                sb.AppendLine("- (none yet)");
            foreach (var (slug, p) in snap.Projects)
            {
                var gh = string.IsNullOrEmpty(p.Github) ? "" : $" [github: {p.Github}]";
                sb.AppendLine($"- `{slug}`: {p.Title}{gh}");
            }
            sb.AppendLine();
            sb.AppendLine("## Endpoints");
            sb.AppendLine("- `GET /api/board` - Full active board snapshot + archived summaries");
            sb.AppendLine("- `GET /api/projects?includeArchived=true` - Compact project index");
            sb.AppendLine("- `GET /api/projects/{slug}` - Full single project (active or archived)");
            sb.AppendLine("- `POST /api/projects` - `{ title, slug?, accent?, shelfNote?, github?, workspaces?, initialNotes? }`");
            sb.AppendLine("- `PATCH /api/projects/{slug}` - `{ title?, slug?, accent?, shelfNote?, github?, clearGithub?, cards?, workspaces? }`");
            sb.AppendLine("- `POST /api/projects/{slug}/archive` - `{ state: \"finished\"|\"cancelled\", summary? }`");
            sb.AppendLine("- `POST /api/projects/{slug}/restore` - Restore archived project");
            sb.AppendLine("- `GET /api/projects/{slug}/files/{filename}` - Read card text (default v1 card is `notes.txt`)");
            sb.AppendLine("- `PUT /api/projects/{slug}/files/{filename}` - Overwrite card text (plain text or `{ content }`)");
            sb.AppendLine("- `POST /api/projects/{slug}/todos` - `{ text, file? }` appends `- [ ] <text>`");
            sb.AppendLine("- `PATCH /api/projects/{slug}/todos` - `{ lineIndex, checked?, file? }` toggles checkbox");
            sb.AppendLine("- `POST /api/projects/{slug}/ai` - `{ id, title, status: \"running\"|\"input\"|\"done\", summary, agent, source, turns, sessionUrl? }`");
            sb.AppendLine("- `POST /api/projects/{slug}/github/refresh` - Pull latest public GitHub commits/PRs/issues");
            sb.AppendLine("- `PUT /api/projects/{slug}/cover` & `DELETE /api/projects/{slug}/cover` - Upload or clear cover image");
            sb.AppendLine("- `POST /api/projects/{slug}/photos` & `DELETE /api/projects/{slug}/photos/{filename}` - Manage Bento gallery photos");
            sb.AppendLine("- `GET|POST /api/workspaces`, `PATCH|DELETE /api/workspaces/{id}`, `POST /api/workspaces/{id}/shelve/{slug}`, `POST /api/workspaces/{id}/open/{slug}`");
            return Results.Text(sb.ToString(), "text/markdown; charset=utf-8");
        });

        // Workspaces
        app.MapGet("/api/workspaces", (BoardStore store) => Results.Ok(store.ReadWorkspaces().Workspaces));

        app.MapPost("/api/workspaces", async (CreateWorkspaceRequest req, BoardStore store) =>
        {
            var (ok, err, ws) = await store.CreateWorkspaceAsync(req);
            return ok ? Results.Created($"/api/workspaces/{ws!.Id}", ws) : Results.BadRequest(new { error = err });
        });

        app.MapPatch("/api/workspaces/{id}", async (string id, PatchWorkspaceRequest req, BoardStore store) =>
        {
            var (ok, err, ws) = await store.PatchWorkspaceAsync(id, req);
            return ok ? Results.Ok(ws) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/workspaces/{id}/shelve/{slug}", async (string id, string slug, BoardStore store) =>
        {
            var (ok, err) = await store.SetProjectShelvedAsync(id, slug, shelved: true);
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/workspaces/{id}/open/{slug}", async (string id, string slug, BoardStore store) =>
        {
            var (ok, err) = await store.SetProjectShelvedAsync(id, slug, shelved: false);
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = err });
        });

        app.MapDelete("/api/workspaces/{id}", async (string id, BoardStore store) =>
        {
            var (ok, err) = await store.DeleteWorkspaceAsync(id);
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = err });
        });

        // Projects & Archive
        app.MapGet("/api/projects", (bool? includeArchived, BoardStore store) =>
            Results.Ok(store.ReadProjectIndex(includeArchived == true)));

        app.MapGet("/api/projects/{slug}", (string slug, BoardStore store) =>
        {
            var proj = store.ReadProject(slug);
            return proj is null ? Results.NotFound(new { error = "Project not found." }) : Results.Ok(proj);
        });

        app.MapPost("/api/projects", async (CreateProjectRequest req, BoardStore store, GitHubFeedService github) =>
        {
            var (ok, err, proj) = await store.CreateProjectAsync(req);
            if (!ok || proj is null) return Results.BadRequest(new { error = err });

            if (!string.IsNullOrWhiteSpace(proj.Github))
            {
                _ = Task.Run(() => github.RefreshProjectAsync(proj.Slug, CancellationToken.None));
            }
            return Results.Created($"/api/projects/{proj.Slug}", proj);
        });

        app.MapPatch("/api/projects/{slug}", async (string slug, PatchProjectRequest req, BoardStore store, GitHubFeedService github) =>
        {
            var (ok, err, proj, ghChanged) = await store.PatchProjectAsync(slug, req);
            if (!ok || proj is null) return Results.BadRequest(new { error = err });

            if (ghChanged && !string.IsNullOrWhiteSpace(proj.Github))
            {
                _ = Task.Run(() => github.RefreshProjectAsync(proj.Slug, CancellationToken.None));
            }
            return Results.Ok(proj);
        });

        app.MapPost("/api/projects/{slug}/archive", async (string slug, ArchiveProjectRequest req, BoardStore store) =>
        {
            var (ok, err) = await store.ArchiveProjectAsync(slug, req);
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/projects/{slug}/restore", async (string slug, string? workspaceId, BoardStore store) =>
        {
            var (ok, err, proj) = await store.RestoreProjectAsync(slug, workspaceId);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        // Text files & Todos
        app.MapGet("/api/projects/{slug}/files/{filename}", (string slug, string filename, BoardStore store) =>
        {
            var content = store.ReadProjectTextFile(slug, filename);
            return content is null
                ? Results.NotFound(new { error = "File not found." })
                : Results.Text(content, "text/plain; charset=utf-8");
        });

        app.MapPut("/api/projects/{slug}/files/{filename}", async (string slug, string filename, HttpRequest httpReq, BoardStore store) =>
        {
            string content;
            if (httpReq.ContentType?.Contains("application/json", StringComparison.OrdinalIgnoreCase) == true)
            {
                using var doc = await JsonDocument.ParseAsync(httpReq.Body);
                content = doc.RootElement.TryGetProperty("content", out var cProp) && cProp.ValueKind == JsonValueKind.String
                    ? cProp.GetString() ?? ""
                    : "";
            }
            else
            {
                using var reader = new StreamReader(httpReq.Body, Encoding.UTF8);
                content = await reader.ReadToEndAsync();
            }

            var (ok, err, proj) = await store.WriteTextFileAsync(slug, filename, content);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        app.MapDelete("/api/projects/{slug}/files/{filename}", async (string slug, string filename, BoardStore store) =>
        {
            var (ok, err) = await store.DeleteTextFileAsync(slug, filename);
            return ok ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/projects/{slug}/todos", async (string slug, AddTodoRequest req, BoardStore store) =>
        {
            var (ok, err, proj) = await store.AddTodoAsync(slug, req);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        app.MapPatch("/api/projects/{slug}/todos", async (string slug, ToggleTodoRequest req, BoardStore store) =>
        {
            var (ok, err, proj) = await store.ToggleTodoAsync(slug, req);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        // Cover & Bento gallery photos
        app.MapPut("/api/projects/{slug}/cover", async (string slug, HttpRequest httpReq, BoardStore store) =>
        {
            if (httpReq.HasFormContentType)
            {
                var form = await httpReq.ReadFormAsync();
                var file = form.Files.FirstOrDefault();
                if (file is null || file.Length == 0)
                    return Results.BadRequest(new { error = "No cover image file uploaded." });
                if (file.Length > MaxUploadBytes)
                    return Results.BadRequest(new { error = "Cover image exceeds 15 MB limit." });

                await using var stream = file.OpenReadStream();
                var (ok, err, proj) = await store.SaveCoverAsync(slug, stream, file.FileName, file.ContentType);
                return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
            }

            if (httpReq.ContentLength > MaxUploadBytes)
                return Results.BadRequest(new { error = "Cover image exceeds 15 MB limit." });

            var (okRaw, errRaw, projRaw) = await store.SaveCoverAsync(slug, httpReq.Body, null, httpReq.ContentType);
            return okRaw ? Results.Ok(projRaw) : Results.BadRequest(new { error = errRaw });
        });

        app.MapDelete("/api/projects/{slug}/cover", async (string slug, BoardStore store) =>
        {
            var (ok, err, proj) = await store.DeleteCoverAsync(slug);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/projects/{slug}/photos", async (string slug, HttpRequest httpReq, BoardStore store) =>
        {
            if (!httpReq.HasFormContentType)
                return Results.BadRequest(new { error = "Upload photos using multipart/form-data." });

            var form = await httpReq.ReadFormAsync();
            if (form.Files.Count == 0)
                return Results.BadRequest(new { error = "No photo files uploaded." });

            var caption = form["caption"].ToString();
            var opened = new List<(Stream Stream, string? FileName, string? ContentType, string? Caption)>();
            try
            {
                foreach (var f in form.Files)
                {
                    if (f.Length == 0) continue;
                    if (f.Length > MaxUploadBytes)
                        return Results.BadRequest(new { error = $"File \"{f.FileName}\" exceeds 15 MB limit." });
                    opened.Add((f.OpenReadStream(), f.FileName, f.ContentType, form.Files.Count == 1 ? caption : null));
                }

                var (ok, err, proj) = await store.AddPhotosAsync(slug, opened);
                return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
            }
            finally
            {
                foreach (var item in opened)
                    await item.Stream.DisposeAsync();
            }
        });

        app.MapDelete("/api/projects/{slug}/photos/{filename}", async (string slug, string filename, BoardStore store) =>
        {
            var (ok, err, proj) = await store.DeletePhotoAsync(slug, filename);
            return ok ? Results.Ok(proj) : Results.BadRequest(new { error = err });
        });

        app.MapGet("/api/projects/{slug}/media/{**path}", (string slug, string path, HttpContext ctx, BoardStore store) =>
        {
            var resolved = store.ResolveMediaFile(slug, path);
            if (resolved is null) return Results.NotFound();
            // URLs carry a ?v=<mtimeTicks> cache-buster, so long private caching is safe and fast on mobile.
            ctx.Response.Headers.CacheControl = "private, max-age=31536000, immutable";
            return Results.File(resolved.Value.FullPath, resolved.Value.ContentType, enableRangeProcessing: true);
        });

        // External feeds: AI push & GitHub pull
        app.MapPost("/api/projects/{slug}/ai", async (string slug, UpsertAiSessionRequest req, BoardStore store) =>
        {
            var (ok, err, session) = await store.UpsertAiSessionAsync(slug, req);
            return ok ? Results.Ok(session) : Results.BadRequest(new { error = err });
        });

        app.MapPost("/api/projects/{slug}/github/refresh", async (string slug, BoardStore store, GitHubFeedService github, CancellationToken ct) =>
        {
            var proj = store.ReadProject(slug);
            if (proj is null) return Results.NotFound(new { error = "Project not found." });
            if (string.IsNullOrWhiteSpace(proj.Github))
                return Results.BadRequest(new { error = "Project has no GitHub repository configured." });

            var feed = await github.RefreshProjectAsync(slug, ct);
            return Results.Ok(new { ok = true, githubFeed = feed, project = store.ReadProject(slug) });
        });
    }
}
