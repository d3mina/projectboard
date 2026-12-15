using System.Security.Cryptography;
using System.Text;

namespace ProjectBoard.Auth;

// Single-token authentication supporting Authorization: Bearer <token> for agents/scripts
// and an HttpOnly cookie for browser UI + native <img> media loads.
public sealed class TokenAuthService
{
    public const string CookieName = "pb_session";

    private readonly byte[]? _tokenHash;
    private readonly byte[]? _cookieHash;
    private readonly string? _cookieValue;

    public bool AuthRequired => _tokenHash is not null;

    public TokenAuthService(string? configuredToken)
    {
        var clean = configuredToken?.Trim();
        if (!string.IsNullOrEmpty(clean))
        {
            _tokenHash = SHA256.HashData(Encoding.UTF8.GetBytes(clean));
            // Derive a distinct cookie token so the raw bearer secret is never stored verbatim in cookies.
            var derived = SHA256.HashData(Encoding.UTF8.GetBytes("projectboard-session-v1:" + clean));
            _cookieValue = Convert.ToHexString(derived).ToLowerInvariant();
            _cookieHash = SHA256.HashData(Encoding.UTF8.GetBytes(_cookieValue));
        }
    }

    public bool ValidateRawToken(string? candidate)
    {
        if (!AuthRequired) return true;
        if (string.IsNullOrWhiteSpace(candidate)) return false;
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes(candidate.Trim()));
        return CryptographicOperations.FixedTimeEquals(hash, _tokenHash);
    }

    public bool IsAuthenticated(HttpContext context)
    {
        if (!AuthRequired) return true;

        var authHeader = context.Request.Headers.Authorization.ToString();
        if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            var bearer = authHeader["Bearer ".Length..].Trim();
            if (ValidateRawToken(bearer)) return true;
        }

        if (context.Request.Cookies.TryGetValue(CookieName, out var cookieVal) && !string.IsNullOrEmpty(cookieVal))
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(cookieVal));
            if (CryptographicOperations.FixedTimeEquals(hash, _cookieHash)) return true;
        }

        return false;
    }

    public void SetSessionCookie(HttpContext context)
    {
        if (_cookieValue is null) return;
        context.Response.Cookies.Append(CookieName, _cookieValue, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = context.Request.IsHttps,
            Path = "/",
            MaxAge = TimeSpan.FromDays(90),
            IsEssential = true
        });
    }

    public void ClearSessionCookie(HttpContext context)
    {
        context.Response.Cookies.Delete(CookieName, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            Secure = context.Request.IsHttps,
            Path = "/"
        });
    }
}
