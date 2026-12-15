using Microsoft.AspNetCore.HttpOverrides;
using ProjectBoard.Auth;
using ProjectBoard.Endpoints;
using ProjectBoard.Models;
using ProjectBoard.Services;

// Resolve wwwroot reliably whether started via `dotnet run --project`, `dotnet <dll>` from another cwd, or Docker.
static string? ResolveWebRoot()
{
    string[] candidates =
    [
        Path.Combine(Directory.GetCurrentDirectory(), "wwwroot"),
        Path.Combine(AppContext.BaseDirectory, "wwwroot"),
        Path.Combine(Directory.GetCurrentDirectory(), "src", "ProjectBoard", "wwwroot")
    ];
    return candidates.FirstOrDefault(Directory.Exists);
}

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = ResolveWebRoot()
});

var dataDir = Environment.GetEnvironmentVariable("PROJECTBOARD_DATA_DIR")?.Trim();
if (string.IsNullOrEmpty(dataDir))
{
    dataDir = Path.Combine(Directory.GetCurrentDirectory(), "_board");
}

var authToken = Environment.GetEnvironmentVariable("PROJECTBOARD_TOKEN");

builder.Services.ConfigureHttpJsonOptions(opts =>
{
    opts.SerializerOptions.PropertyNamingPolicy = BoardJson.DiskOptions.PropertyNamingPolicy;
    opts.SerializerOptions.DefaultIgnoreCondition = BoardJson.DiskOptions.DefaultIgnoreCondition;
});

builder.Services.Configure<ForwardedHeadersOptions>(opts =>
{
    opts.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    // Caddy runs on the same host or Docker bridge network; accept forwarded headers from reverse proxy.
    opts.KnownIPNetworks.Clear();
    opts.KnownProxies.Clear();
});

builder.Services.AddSingleton(new BoardStore(dataDir));
builder.Services.AddSingleton(new TokenAuthService(authToken));
builder.Services.AddHttpClient("github", client =>
{
    client.Timeout = TimeSpan.FromSeconds(15);
});
builder.Services.AddSingleton<GitHubFeedService>();
builder.Services.AddHostedService<GitHubPollingWorker>();

var app = builder.Build();

app.UseForwardedHeaders();

// Protect all /api/* routes (except health and auth endpoints) with Bearer token or HttpOnly cookie.
app.Use(async (ctx, next) =>
{
    var path = ctx.Request.Path.Value ?? "";
    if (path.StartsWith("/api/", StringComparison.OrdinalIgnoreCase) &&
        !path.Equals("/api/health", StringComparison.OrdinalIgnoreCase) &&
        !path.StartsWith("/api/auth/", StringComparison.OrdinalIgnoreCase))
    {
        var auth = ctx.RequestServices.GetRequiredService<TokenAuthService>();
        if (!auth.IsAuthenticated(ctx))
        {
            ctx.Response.StatusCode = StatusCodes.Status401Unauthorized;
            ctx.Response.ContentType = "application/json; charset=utf-8";
            await ctx.Response.WriteAsync("{\"error\":\"Unauthorized. Provide Authorization: Bearer <token> or sign in via /api/auth/login.\"}");
            return;
        }
    }
    await next();
});

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapBoardEndpoints();

app.Logger.LogInformation("ProjectBoard listening. Data dir: {DataDir}. Token auth required: {AuthRequired}",
    app.Services.GetRequiredService<BoardStore>().RootDir,
    app.Services.GetRequiredService<TokenAuthService>().AuthRequired);

app.Run();
