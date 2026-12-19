using System.Security.Claims;
using System.Text.Json;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Monica.Api.Data;
using Monica.Api.Models;

namespace Monica.Api.Endpoints;

public static class SocietyEndpoints
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public static void MapSocietyEndpoints(this WebApplication app)
    {
        var group = app.MapGroup("/api/society")
            .RequireAuthorization()
            .AddEndpointFilter(EnforcePasswordChangeAsync);

        group.MapGet("/", async (
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var snapshot = await db.SocietySnapshots.AsNoTracking().SingleOrDefaultAsync(
                item => item.Id == 1,
                cancellationToken);
            if (snapshot is null)
            {
                return Results.NotFound(new { message = "Society data has not been initialized." });
            }

            var envelope = ToVisibleEnvelope(snapshot, principal);
            return envelope is null ? Results.Forbid() : Results.Ok(envelope);
        });

        group.MapPut("/my-flat/vehicles", async (
            MemberVehiclesUpdateRequest request,
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var snapshot = await db.SocietySnapshots.SingleOrDefaultAsync(item => item.Id == 1, cancellationToken);
            if (snapshot is null)
            {
                return Results.NotFound(new { message = "Society data has not been initialized." });
            }

            var data = JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions)
                ?? throw new InvalidOperationException("Stored society data is invalid.");
            var accountId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
            var account = data.MemberAccounts.SingleOrDefault(item =>
                item.Id == accountId && item.Active);
            if (account is null)
            {
                return Results.Forbid();
            }

            var flat = data.Flats.SingleOrDefault(item => item.Id == account.FlatId);
            if (flat is null)
            {
                return Results.Conflict(new { message = "The resident's flat is unavailable." });
            }

            if (request.Revision != snapshot.Revision)
            {
                return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
            }

            if (request.Vehicles is null || request.Vehicles.Any(item => item is null))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["vehicles"] = ["A valid vehicle list is required."],
                });
            }

            var updates = request.Vehicles
                .OfType<MemberVehicleInput>()
                .Select(vehicle => new
                {
                    Vehicle = vehicle,
                    Id = vehicle.Id?.Trim() ?? "",
                    Number = NormalizeVehicleNumber(vehicle.VehicleNumber ?? ""),
                })
                .ToArray();

            if (updates.Any(item =>
                    string.IsNullOrWhiteSpace(item.Id) ||
                    item.Id.Length > 120 ||
                    item.Vehicle.Type is not ("2W" or "4W") ||
                    string.IsNullOrWhiteSpace(item.Vehicle.VehicleNumber) ||
                    item.Vehicle.VehicleNumber.Length > 40 ||
                    item.Number.Length is 0 or > 40 ||
                    (item.Vehicle.Name?.Length ?? 0) > 120 ||
                    (item.Vehicle.PhotoDataUrl?.Length ?? 0) > 8 * 1024 * 1024) ||
                updates.Select(item => item.Id).Distinct(StringComparer.Ordinal).Count() != updates.Length ||
                updates.Select(item => item.Number).Distinct(StringComparer.Ordinal).Count() != updates.Length)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["vehicles"] = ["Vehicle type, registration number, name, or photo is invalid; registrations must be unique."],
                });
            }

            var usedVehicleIds = data.Flats
                .Where(item => item.Id != flat.Id)
                .SelectMany(item => item.Vehicles)
                .Select(item => item.Id)
                .ToHashSet(StringComparer.Ordinal);
            var usedVehicleNumbers = data.Flats
                .Where(item => item.Id != flat.Id)
                .SelectMany(item => item.Vehicles)
                .Select(item => NormalizeVehicleNumber(item.VehicleNumber))
                .ToHashSet(StringComparer.Ordinal);

            if (updates.Any(item => usedVehicleIds.Contains(item.Id) || usedVehicleNumbers.Contains(item.Number)))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["vehicles"] = ["A vehicle ID or registration number is already assigned to another flat."],
                });
            }

            flat.Vehicles = updates.Select(item => new Vehicle
            {
                Id = item.Id,
                Type = item.Vehicle.Type!,
                VehicleNumber = item.Number,
                Name = string.IsNullOrWhiteSpace(item.Vehicle.Name) ? null : item.Vehicle.Name.Trim(),
                PhotoDataUrl = item.Vehicle.PhotoDataUrl,
            }).ToList();
            snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
            snapshot.Revision++;
            snapshot.UpdatedAt = DateTimeOffset.UtcNow;
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
            }

            var envelope = ToVisibleEnvelope(snapshot, principal);
            return envelope is null ? Results.Forbid() : Results.Ok(envelope);
        }).RequireAuthorization(policy => policy.RequireRole(UserRoles.Member));

        group.MapPut("/notifications/{id}/read", async (
            string id,
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var username = principal.Identity?.Name;
            if (string.IsNullOrWhiteSpace(username))
            {
                return Results.Unauthorized();
            }

            var snapshot = await db.SocietySnapshots.SingleOrDefaultAsync(item => item.Id == 1, cancellationToken);
            if (snapshot is null)
            {
                return Results.NotFound(new { message = "Society data has not been initialized." });
            }

            var data = JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions)
                ?? throw new InvalidOperationException("Stored society data is invalid.");
            var notification = data.Notifications.SingleOrDefault(item =>
                item.Id == id && item.TargetUsername.Equals(username, StringComparison.OrdinalIgnoreCase));
            if (notification is null)
            {
                return Results.NotFound(new { message = "Notification was not found for this account." });
            }

            if (!notification.Read)
            {
                notification.Read = true;
                snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
                snapshot.Revision++;
                snapshot.UpdatedAt = DateTimeOffset.UtcNow;
                try
                {
                    await db.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateConcurrencyException)
                {
                    return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
                }
            }

            var envelope = ToVisibleEnvelope(snapshot, principal);
            return envelope is null ? Results.Forbid() : Results.Ok(envelope);
        });

        group.MapPut("/notifications/read-all", async (
            ClaimsPrincipal principal,
            MonicaDbContext db,
            CancellationToken cancellationToken) =>
        {
            var username = principal.Identity?.Name;
            if (string.IsNullOrWhiteSpace(username))
            {
                return Results.Unauthorized();
            }

            var snapshot = await db.SocietySnapshots.SingleOrDefaultAsync(item => item.Id == 1, cancellationToken);
            if (snapshot is null)
            {
                return Results.NotFound(new { message = "Society data has not been initialized." });
            }

            var data = JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions)
                ?? throw new InvalidOperationException("Stored society data is invalid.");
            var unread = data.Notifications.Where(item =>
                !item.Read && item.TargetUsername.Equals(username, StringComparison.OrdinalIgnoreCase)).ToArray();
            if (unread.Length > 0)
            {
                foreach (var notification in unread) notification.Read = true;
                snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
                snapshot.Revision++;
                snapshot.UpdatedAt = DateTimeOffset.UtcNow;
                try
                {
                    await db.SaveChangesAsync(cancellationToken);
                }
                catch (DbUpdateConcurrencyException)
                {
                    return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
                }
            }

            var envelope = ToVisibleEnvelope(snapshot, principal);
            return envelope is null ? Results.Forbid() : Results.Ok(envelope);
        });

        group.MapPost("/initialize", async (
            SocietyWriteRequest request,
            MonicaDbContext db,
            ClaimsPrincipal principal,
            IPasswordHasher<AccountCredential> hasher,
            CancellationToken cancellationToken) =>
        {
            var data = request.Data;
            var error = ValidateSociety(data);
            if (error is not null)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["society"] = [error] });
            }

            if (await db.SocietySnapshots.AnyAsync(item => item.Id == 1, cancellationToken))
            {
                return Results.Conflict(new { message = "Society data has already been initialized." });
            }

            var snapshot = new SocietySnapshot
            {
                Id = 1,
                Payload = JsonSerializer.Serialize(data, JsonOptions),
                Revision = 1,
                UpdatedAt = DateTimeOffset.UtcNow,
            };
            db.SocietySnapshots.Add(snapshot);

            var userId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
            var admin = userId is null ? null : await db.AccountCredentials.FindAsync([userId], cancellationToken);
            if (admin is null || admin.Role != UserRoles.Admin)
            {
                return Results.Forbid();
            }

            var passwords = request.PasswordChanges ?? [];
            var accountUsernames = data.MemberAccounts.Select(account => account.Username.Trim().ToLowerInvariant()).ToArray();
            if (accountUsernames.Distinct(StringComparer.Ordinal).Count() != accountUsernames.Length ||
                accountUsernames.Contains(admin.Username, StringComparer.Ordinal))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["memberAccounts"] = ["Resident usernames must be unique and cannot match the administrator username."],
                });
            }

            foreach (var account in data.MemberAccounts)
            {
                passwords.TryGetValue(account.Id, out var password);
                if (!account.Active) continue;
                if (string.IsNullOrWhiteSpace(password) || password.Length < 6)
                {
                    return Results.ValidationProblem(new Dictionary<string, string[]>
                    {
                        ["passwordChanges"] = [$"A password of at least 6 characters is required for resident account '{account.Username}'."],
                    });
                }

                var credential = new AccountCredential
                {
                    Id = account.Id,
                    Username = account.Username.Trim().ToLowerInvariant(),
                    Role = UserRoles.Member,
                    DisplayName = account.ResidentName.Trim(),
                    Phone = account.Phone.Trim(),
                    Active = true,
                };
                account.MustChangePassword = true;
                credential.PasswordHash = hasher.HashPassword(credential, password);
                db.AccountCredentials.Add(credential);
            }

            snapshot.Payload = JsonSerializer.Serialize(data, JsonOptions);
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { message = "Society data was initialized by another administrator." });
            }
            catch (DbUpdateException)
            {
                if (await db.SocietySnapshots.AsNoTracking().AnyAsync(item => item.Id == 1, cancellationToken))
                {
                    return Results.Conflict(new { message = "Society data was initialized by another administrator." });
                }

                throw;
            }
            return Results.Created("/api/society", ToEnvelope(snapshot));
        }).RequireAuthorization(policy => policy.RequireRole(UserRoles.Admin));

        group.MapPut("/", async (
            SocietyWriteRequest request,
            MonicaDbContext db,
            IPasswordHasher<AccountCredential> hasher,
            CancellationToken cancellationToken) =>
        {
            var error = ValidateSociety(request.Data);
            if (error is not null)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["society"] = [error] });
            }

            var usernames = request.Data.MemberAccounts.Select(account => account.Username.Trim().ToLowerInvariant()).ToArray();
            if (usernames.Distinct(StringComparer.Ordinal).Count() != usernames.Length)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["memberAccounts"] = ["Resident usernames must be unique."],
                });
            }

            var requestedIdsByUsername = request.Data.MemberAccounts.ToDictionary(
                account => account.Username.Trim().ToLowerInvariant(),
                account => account.Id,
                StringComparer.Ordinal);
            var usernameCollisions = await db.AccountCredentials
                .Where(account => usernames.Contains(account.Username))
                .Select(account => new { account.Id, account.Username })
                .ToListAsync(cancellationToken);
            if (usernameCollisions.Any(account =>
                    !requestedIdsByUsername.TryGetValue(account.Username, out var requestedId) ||
                    requestedId != account.Id))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["memberAccounts"] = ["Usernames must be unique and cannot match the administrator username."],
                });
            }

            var snapshot = await db.SocietySnapshots.SingleOrDefaultAsync(item => item.Id == 1, cancellationToken);
            if (snapshot is null)
            {
                return Results.Conflict(new { message = "Society data has not been initialized." });
            }

            if (request.Revision != snapshot.Revision)
            {
                return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
            }

            var passwordChanges = request.PasswordChanges ?? [];
            var memberIds = request.Data.MemberAccounts.Select(account => account.Id).ToHashSet(StringComparer.Ordinal);
            if (passwordChanges.Keys.Any(id => !memberIds.Contains(id)) ||
                passwordChanges.Any(change => string.IsNullOrWhiteSpace(change.Value) || change.Value.Length < 6))
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["passwordChanges"] = ["Passwords must be at least 6 characters and belong to an account in this society."],
                });
            }

            var memberCredentials = await db.AccountCredentials
                .Where(account => account.Role == UserRoles.Member)
                .ToListAsync(cancellationToken);
            foreach (var account in request.Data.MemberAccounts)
            {
                var credential = memberCredentials.SingleOrDefault(item => item.Id == account.Id);
                passwordChanges.TryGetValue(account.Id, out var newPassword);
                if (account.Active && credential is null && string.IsNullOrEmpty(newPassword))
                {
                    return Results.ValidationProblem(new Dictionary<string, string[]>
                    {
                        ["passwordChanges"] = [$"A password is required for the new resident account '{account.Username}'."],
                    });
                }

                if (credential is null && account.Active)
                {
                    credential = new AccountCredential { Id = account.Id, Role = UserRoles.Member };
                    db.AccountCredentials.Add(credential);
                    memberCredentials.Add(credential);
                }

                if (credential is null)
                {
                    continue;
                }

                credential.Username = account.Username.Trim().ToLowerInvariant();
                credential.DisplayName = account.ResidentName.Trim();
                credential.Phone = account.Phone.Trim();
                credential.Active = account.Active;
                if (!string.IsNullOrEmpty(newPassword))
                {
                    credential.PasswordHash = hasher.HashPassword(credential, newPassword);
                    account.MustChangePassword = true;
                }
            }

            var removedCredentials = memberCredentials
                .Where(credential => !memberIds.Contains(credential.Id))
                .ToArray();
            db.AccountCredentials.RemoveRange(removedCredentials);

            snapshot.Payload = JsonSerializer.Serialize(request.Data, JsonOptions);
            snapshot.Revision++;
            snapshot.UpdatedAt = DateTimeOffset.UtcNow;
            try
            {
                await db.SaveChangesAsync(cancellationToken);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Results.Conflict(new { message = "Society data changed on another device. Reload before saving." });
            }
            return Results.Ok(ToEnvelope(snapshot));
        }).RequireAuthorization(policy => policy.RequireRole(UserRoles.Admin));
    }

    private static SocietyEnvelope ToEnvelope(SocietySnapshot snapshot)
    {
        var data = JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions)
            ?? throw new InvalidOperationException("Stored society data is invalid.");
        return new SocietyEnvelope(data, snapshot.Revision, snapshot.UpdatedAt);
    }

    private static string NormalizeVehicleNumber(string value) =>
        new(value.Where(character => !char.IsWhiteSpace(character) && character != '-')
            .Select(char.ToUpperInvariant)
            .ToArray());

    private static SocietyEnvelope? ToVisibleEnvelope(SocietySnapshot snapshot, ClaimsPrincipal principal)
    {
        var envelope = ToEnvelope(snapshot);
        var role = principal.FindFirstValue(ClaimTypes.Role);
        if (role == UserRoles.Admin) return envelope;
        if (role != UserRoles.Member) return null;

        var accountId = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        var account = envelope.Data.MemberAccounts.SingleOrDefault(item =>
            item.Id == accountId && item.Active);
        if (account is null) return null;

        var flat = envelope.Data.Flats.SingleOrDefault(item => item.Id == account.FlatId);
        if (flat is null) return null;

        var phase = envelope.Data.Phases.SingleOrDefault(item => item.Id == flat.PhaseId);
        var wing = envelope.Data.Wings.SingleOrDefault(item =>
            item.Id == flat.WingId && item.PhaseId == flat.PhaseId);
        if (phase is null || wing is null) return null;

        var scopedData = new SocietyData
        {
            SocietyName = envelope.Data.SocietyName,
            Phases = [phase],
            Wings = [wing],
            Flats = envelope.Data.Flats
                .Where(item => item.PhaseId == phase.Id && item.WingId == wing.Id)
                .ToList(),
            MemberAccounts = [account],
            ResidentColors = envelope.Data.ResidentColors,
            Notifications = envelope.Data.Notifications
                .Where(item => item.TargetUsername.Equals(account.Username, StringComparison.OrdinalIgnoreCase))
                .ToList(),
        };
        return envelope with { Data = scopedData };
    }

    private static async ValueTask<object?> EnforcePasswordChangeAsync(
        EndpointFilterInvocationContext context,
        EndpointFilterDelegate next)
    {
        var principal = context.HttpContext.User;
        if (!string.Equals(principal.FindFirstValue(ClaimTypes.Role), UserRoles.Member, StringComparison.Ordinal))
        {
            return await next(context);
        }

        var id = principal.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id is null)
        {
            return Results.Unauthorized();
        }

        var db = context.HttpContext.RequestServices.GetRequiredService<MonicaDbContext>();
        var snapshot = await db.SocietySnapshots.AsNoTracking().SingleOrDefaultAsync(
            item => item.Id == 1,
            context.HttpContext.RequestAborted);
        var data = snapshot is null ? null : JsonSerializer.Deserialize<SocietyData>(snapshot.Payload, JsonOptions);
        var account = data?.MemberAccounts.SingleOrDefault(item => item.Id == id && item.Active);
        if (account?.MustChangePassword == true)
        {
            return Results.Json(
                new { message = "Change your temporary password before accessing society data." },
                statusCode: StatusCodes.Status403Forbidden);
        }

        return await next(context);
    }

    private static string? ValidateSociety(SocietyData? data)
    {
        if (data is null || string.IsNullOrWhiteSpace(data.SocietyName) ||
            data.Phases is null || data.Wings is null || data.Flats is null ||
            data.MemberAccounts is null || data.ResidentColors is null || data.Notifications is null)
        {
            return "Society name and all collection values are required.";
        }

        if (data.Phases.Any(item => item is null) ||
            data.Wings.Any(item => item is null) ||
            data.Flats.Any(item => item is null) ||
            data.MemberAccounts.Any(item => item is null) ||
            data.Notifications.Any(item => item is null) ||
            data.Flats.Any(item => item.Vehicles is null || item.Vehicles.Any(vehicle => vehicle is null)))
        {
            return "Society collections cannot contain null entries.";
        }

        if (data.SocietyName.Trim().Length > 120)
        {
            return "Society name must be at most 120 characters.";
        }

        var ids = data.Phases.Select(item => item.Id)
            .Concat(data.Wings.Select(item => item.Id))
            .Concat(data.Flats.Select(item => item.Id))
            .Concat(data.MemberAccounts.Select(item => item.Id))
            .Concat(data.Flats.SelectMany(item => item.Vehicles ?? []).Select(item => item.Id))
            .Concat(data.Notifications.Select(item => item.Id));
        if (ids.Any(string.IsNullOrWhiteSpace) || ids.Distinct(StringComparer.Ordinal).Count() != ids.Count())
        {
            return "Every society object must have a unique, non-empty ID.";
        }

        if (data.Phases.Any(item => string.IsNullOrWhiteSpace(item.Name)) ||
            data.Wings.Any(item => string.IsNullOrWhiteSpace(item.Name) || item.TotalFloors is < 1 or > 100) ||
            data.Flats.Any(item => string.IsNullOrWhiteSpace(item.FlatNo) || item.FloorNumber < 1 ||
                                   item.Vehicles is null || item.Vehicles.Any(vehicle =>
                                       string.IsNullOrWhiteSpace(vehicle.VehicleNumber) ||
                                       vehicle.Type is not ("2W" or "4W"))))
        {
            return "Phase, wing, flat, and vehicle details contain invalid values.";
        }

        var phaseIds = data.Phases.Select(item => item.Id).ToHashSet(StringComparer.Ordinal);
        var wings = data.Wings.ToDictionary(item => item.Id, StringComparer.Ordinal);
        if (data.Wings.Any(item => !phaseIds.Contains(item.PhaseId)) ||
            data.Flats.Any(item => !phaseIds.Contains(item.PhaseId) ||
                                  !wings.TryGetValue(item.WingId, out var wing) ||
                                  wing.PhaseId != item.PhaseId ||
                                  item.FloorNumber > wing.TotalFloors) ||
            data.MemberAccounts.Any(item => string.IsNullOrWhiteSpace(item.Username) ||
                                            item.Username.Trim().Length > 100 ||
                                            string.IsNullOrWhiteSpace(item.ResidentName) ||
                                            item.ResidentName.Trim().Length > 120 ||
            item.Phone is null ||
                                            (item.Phone?.Length ?? 0) > 40 ||
                                            item.ResidentType is not ("Owner" or "Tenant") ||
                                            !data.Flats.Any(flat => flat.Id == item.FlatId)))
        {
            return "Wings, flats, or resident accounts reference missing society data.";
        }

        if (!System.Text.RegularExpressions.Regex.IsMatch(data.ResidentColors.Owner ?? "", "^#[0-9a-fA-F]{6}$") ||
            !System.Text.RegularExpressions.Regex.IsMatch(data.ResidentColors.Tenant ?? "", "^#[0-9a-fA-F]{6}$"))
        {
            return "Resident colors must be valid six-digit hex colors.";
        }

        return null;
    }
}
