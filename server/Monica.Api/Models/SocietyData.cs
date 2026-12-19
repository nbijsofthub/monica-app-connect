namespace Monica.Api.Models;

public static class UserRoles
{
    public const string Admin = "admin";
    public const string Member = "member";
}

public sealed class SocietyData
{
    public string SocietyName { get; set; } = "Monica Classic Apartment";
    public List<Phase> Phases { get; set; } = [];
    public List<Wing> Wings { get; set; } = [];
    public List<Flat> Flats { get; set; } = [];
    public List<MemberAccount> MemberAccounts { get; set; } = [];
    public ResidentColors ResidentColors { get; set; } = new();
    public List<AppNotification> Notifications { get; set; } = [];
}

public sealed class Phase
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
}

public sealed class Wing
{
    public string Id { get; set; } = "";
    public string PhaseId { get; set; } = "";
    public string Name { get; set; } = "";
    public int TotalFloors { get; set; }
}

public sealed class Vehicle
{
    public string Id { get; set; } = "";
    public string Type { get; set; } = "";
    public string VehicleNumber { get; set; } = "";
    public string? Name { get; set; }
    public string? PhotoDataUrl { get; set; }
}

public sealed class Flat
{
    public string Id { get; set; } = "";
    public string PhaseId { get; set; } = "";
    public string WingId { get; set; } = "";
    public int FloorNumber { get; set; }
    public string FlatNo { get; set; } = "";
    public string FlatType { get; set; } = "";
    public string OwnerName { get; set; } = "";
    public string OwnerPhone { get; set; } = "";
    public string OwnerGender { get; set; } = "";
    public bool IsOwnerLiving { get; set; }
    public string TenantName { get; set; } = "";
    public string TenantPhone { get; set; } = "";
    public string TenantGender { get; set; } = "";
    public List<Vehicle> Vehicles { get; set; } = [];
}

public sealed class MemberAccount
{
    public string Id { get; set; } = "";
    public string FlatId { get; set; } = "";
    public string ResidentType { get; set; } = "";
    public string ResidentName { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Username { get; set; } = "";
    public bool Active { get; set; }
    public bool MustChangePassword { get; set; }
}

public sealed class ResidentColors
{
    public string Owner { get; set; } = "#16866d";
    public string Tenant { get; set; } = "#bd641b";
}

public sealed class AppNotification
{
    public string Id { get; set; } = "";
    public string TargetUsername { get; set; } = "";
    public string Title { get; set; } = "";
    public string Message { get; set; } = "";
    public string CreatedAt { get; set; } = "";
    public bool Read { get; set; }
}
