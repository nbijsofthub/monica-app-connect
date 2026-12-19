namespace Monica.Api.Models;

public sealed record LoginRequest(string Username, string Password);
public sealed record AuthUser(
    string Username,
    string Role,
    string? FlatId,
    string? ResidentName,
    string? DisplayName,
    string? Phone,
    bool MustChangePassword = false);
public sealed record LoginResponse(string Token, DateTimeOffset ExpiresAt, AuthUser User);
public sealed record ProfileUpdateRequest(string DisplayName, string Phone);
/// <summary>Supplies the current password and the replacement password for an authenticated account.</summary>
public sealed record PasswordChangeRequest(string CurrentPassword, string NewPassword);
public sealed record SocietyEnvelope(SocietyData Data, long Revision, DateTimeOffset UpdatedAt);
public sealed record SocietyWriteRequest(SocietyData Data, long Revision, Dictionary<string, string>? PasswordChanges);
/// <summary>Updates the vehicle list for the authenticated member's flat.</summary>
public sealed record MemberVehiclesUpdateRequest(long Revision, List<MemberVehicleInput?>? Vehicles);
/// <summary>Describes a vehicle supplied by an authenticated member.</summary>
public sealed record MemberVehicleInput(
    string? Id,
    string? Type,
    string? VehicleNumber,
    string? Name,
    string? PhotoDataUrl);
