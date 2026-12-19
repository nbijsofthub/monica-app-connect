namespace Monica.Api.Models;

public sealed class SocietySnapshot
{
    public int Id { get; set; }
    public string Payload { get; set; } = "";
    public long Revision { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
}

public sealed class AccountCredential
{
    public string Id { get; set; } = "";
    public string Username { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = UserRoles.Member;
    public string DisplayName { get; set; } = "";
    public string Phone { get; set; } = "";
    public bool Active { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
