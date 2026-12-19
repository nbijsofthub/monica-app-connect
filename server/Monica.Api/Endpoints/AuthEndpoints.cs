using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Monica.Api.Data;
using Monica.Api.Models;

namespace Monica.Api.Endpoints;

public static class AuthEndpoints
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static void MapAuthEndpoints(this WebApplication app, string issuer, string audience, byte[] signingKey)
    {
        var group = app.MapGroup("/api/auth");

        group.MapPost("/login", async (
            LoginRequest request,
            MonicaDbContext db,
            IPasswordHasher<AccountCredential> hasher,
            CancellationToken cancellationToken) =>
        {
            var username = request.Username?.Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(username) || username.Length > 100 ||
                string.IsNullOrEmpty(request.Password) || request.Password.Length > 1024)
            {
                return Results.Unauthorized();
            }

            var credential = await db.AccountCredentials.SingleOrDefaultAsync(
                account => account.Username == username,
                cancellationToken);

            if (credential is null || !credential.Active)
            {
                return Results.Unauthorized();
            }

            var verification = hasher.VerifyHashedPassword(credential, credential.PasswordHash, request.Password);
            if (verification == PasswordVerificationResult.Failed)
            {
                return Results.Unauthorized();
            }

            if (verification == PasswordVerificationResult.SuccessRehashNeeded)
            {
                credential.PasswordHash = hasher.HashPassword(credential, request.Password);
                await db.SaveChangesAsync(cancellationToken);
            }

            var user = await ResolveUserAsync(db, credential, cancellationToken);
            var expiresAt = DateTimeOffset.UtcNow.AddHours(8);
            var token = CreateToken(credential, issuer, audience, signingKey, expiresAt);
            return Results.Ok(new LoginResponse(token, expiresAt, user));
        }).RequireRateLimiting("login");

        group.MapGet("/me", async (
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
            if (id is null)
            {
                return Results.Unauthorized();
            }

            var credential = await db.AccountCredentials.FindAsync([id], cancellationToken);
            if (credential is null || !credential.Active)
            {
                return Results.Unauthorized();
            }

            return Results.Ok(await ResolveUserAsync(db, credential, cancellationToken));
        }).RequireAuthorization();

        group.MapPut("/profile", async (
            ProfileUpdateRequest request,
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var displayName = request.DisplayName?.Trim() ?? "";
            var phone = request.Phone?.Trim() ?? "";
            if (displayName.Length is 0 or > 120 || phone.Length > 40)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["profile"] = ["A name is required and must be at most 120 characters; phone must be at most 40 characters."],
                });
            }

            var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
            var credential = id is null
                ? null
                : await db.AccountCredentials.FindAsync([id], cancellationToken);
            if (credential is null || !credential.Active)
            {
                return Results.Unauthorized();
            }

            if (credential.Role == UserRoles.Member)
            {
                var snapshot = await db.SocietySnapshots.FindAsync([1], cancellationToken);
                if (snapshot is null)
                {
                    return Results.Conflict(new { message = "Society data has not been initialized." });
                }

                var data = JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions);
                var account = data?.MemberAccounts.SingleOrDefault(item => item.Id == credential.Id);
                if (data is null || account is null)
                {
                    return Results.Conflict(new { message = "The resident account no longer exists in society data." });
                }

                account.ResidentName = displayName;
                account.Phone = phone;
                var flat = data.Flats.SingleOrDefault(item => item.Id == account.FlatId);
                if (flat is not null && account.ResidentType == "Owner")
                {
                    flat.OwnerName = displayName;
                    flat.OwnerPhone = phone;
                }
                else if (flat is not null && account.ResidentType == "Tenant")
                {
                    flat.TenantName = displayName;
                    flat.TenantPhone = phone;
                }

                snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
                snapshot.Revision++;
                snapshot.UpdatedAt = DateTimeOffset.UtcNow;
            }

            credential.DisplayName = displayName;
            credential.Phone = phone;
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { message = "Society data changed while saving. Reload and try again." });
            }

            return Results.Ok(await ResolveUserAsync(db, credential, cancellationToken));
        }).RequireAuthorization();

        group.MapPut("/password", async (
            PasswordChangeRequest request,
            ClaimsPrincipal principal,
            MonicaDbContext db,
            IPasswordHasher<AccountCredential> hasher,
            CancellationToken cancellationToken) =>
        {
            if (string.IsNullOrEmpty(request.CurrentPassword) || request.CurrentPassword.Length > 1024 ||
                string.IsNullOrEmpty(request.NewPassword) || request.NewPassword.Length < 12 ||
                request.NewPassword.Length > 1024 ||
                string.Equals(request.CurrentPassword, request.NewPassword, StringComparison.Ordinal))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["password"] = ["Enter your current password and a different new password of at least 12 characters."],
                });
            }

            var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
            var credential = id is null
                ? null
                : await db.AccountCredentials.FindAsync([id], cancellationToken);
            if (credential is null || !credential.Active)
            {
                return Results.Unauthorized();
            }

            if (credential.Role != UserRoles.Member)
            {
                return Results.Forbid();
            }

            if (hasher.VerifyHashedPassword(credential, credential.PasswordHash, request.CurrentPassword) ==
                PasswordVerificationResult.Failed)
            {
                return Results.Unauthorized();
            }

            var snapshot = await db.SocietySnapshots.SingleOrDefaultAsync(
                item => item.Id == 1,
                cancellationToken);
            var data = snapshot is null
                ? null
                : JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions);
            var account = data?.MemberAccounts.SingleOrDefault(item => item.Id == credential.Id && item.Active);
            if (snapshot is null || data is null || account is null)
            {
                return Results.Conflict(new { message = "The resident account no longer exists in society data." });
            }

            credential.PasswordHash = hasher.HashPassword(credential, request.NewPassword);
            account.MustChangePassword = false;
            snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
            snapshot.Revision++;
            snapshot.UpdatedAt = DateTimeOffset.UtcNow;

            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { message = "Society data changed while saving. Reload and try again." });
            }

            return Results.Ok(await ResolveUserAsync(db, credential, cancellationToken));
        })
            .RequireAuthorization()
            .WithSummary("Change the authenticated resident's password")
            .WithDescription("Requires the current password and a different replacement of at least 12 characters.")
            .Produces<AuthUser>()
            .ProducesValidationProblem()
            .Produces(StatusCodes.Status401Unauthorized)
            .Produces(StatusCodes.Status403Forbidden)
            .Produces(StatusCodes.Status409Conflict);
    }

    private static string CreateToken(
        AccountCredential credential,
        string issuer,
        string audience,
        byte[] signingKey,
        DateTimeOffset expiresAt)
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, credential.Id),
            new Claim(ClaimTypes.Name, credential.Username),
            new Claim(ClaimTypes.Role, credential.Role),
        };
        var token = new JwtSecurityToken(
            issuer,
            audience,
            claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt.UtcDateTime,
            signingCredentials: new SigningCredentials(new SymmetricSecurityKey(signingKey), SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    private static async Task<AuthUser> ResolveUserAsync(
        MonicaDbContext db,
        AccountCredential credential,
        CancellationToken cancellationToken)
    {
        if (credential.Role == UserRoles.Admin)
        {
            return new AuthUser(credential.Username, credential.Role, null, null, credential.DisplayName, credential.Phone);
        }

        var snapshot = await db.SocietySnapshots.AsNoTracking().SingleOrDefaultAsync(
            item => item.Id == 1,
            cancellationToken);
        var data = snapshot is null ? null : JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions);
        var account = data?.MemberAccounts.SingleOrDefault(item => item.Id == credential.Id && item.Active);
        return account is null
            ? new AuthUser(credential.Username, credential.Role, null, null, credential.DisplayName, credential.Phone)
            : new AuthUser(
                credential.Username,
                credential.Role,
                account.FlatId,
                account.ResidentName,
                account.ResidentName,
                account.Phone,
                account.MustChangePassword);
    }
}
