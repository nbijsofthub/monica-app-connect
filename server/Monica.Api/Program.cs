using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Monica.Api.Data;
using Monica.Api.Endpoints;
using Monica.Api.Models;

var builder = WebApplication.CreateBuilder(args);

var signingKey = builder.Configuration["Jwt:SigningKey"];
if (string.IsNullOrWhiteSpace(signingKey) || Encoding.UTF8.GetByteCount(signingKey) < 32)
{
    throw new InvalidOperationException("Configure Jwt:SigningKey with at least 32 bytes using a secret store or environment variable.");
}

var databaseProvider = builder.Configuration["Database:Provider"] ?? "Sqlite";
var connectionString = builder.Configuration.GetConnectionString("Default");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("Configure the Default database connection string.");
}

if (databaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
{
    if (!builder.Environment.IsDevelopment())
    {
        throw new InvalidOperationException("SQLite is for local development only. Configure Database:Provider=SqlServer outside Development.");
    }

    var databasePath = connectionString.Replace("Data Source=App_Data/", $"Data Source={Path.Combine(builder.Environment.ContentRootPath, "App_Data")}{Path.DirectorySeparatorChar}", StringComparison.OrdinalIgnoreCase);
    Directory.CreateDirectory(Path.Combine(builder.Environment.ContentRootPath, "App_Data"));
    builder.Services.AddDbContext<MonicaDbContext>(options => options.UseSqlite(databasePath));
}
else if (databaseProvider.Equals("SqlServer", StringComparison.OrdinalIgnoreCase))
{
    builder.Services.AddDbContext<MonicaDbContext>(options =>
        options.UseSqlServer(connectionString, sql => sql.EnableRetryOnFailure()));
}
else
{
    throw new InvalidOperationException("Database:Provider must be Sqlite or SqlServer.");
}

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
{
    if (allowedOrigins.Length == 0)
    {
        throw new InvalidOperationException("Configure at least one Cors:AllowedOrigins entry.");
    }

    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod();
}));

builder.Services.AddSingleton<IPasswordHasher<AccountCredential>, PasswordHasher<AccountCredential>>();
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("login", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 5,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0,
                AutoReplenishment = true,
            }));
});

var issuer = builder.Configuration["Jwt:Issuer"] ?? "Monica.Api";
var audience = builder.Configuration["Jwt:Audience"] ?? "Monica.App";
var signingKeyBytes = Encoding.UTF8.GetBytes(signingKey);
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = issuer,
            ValidateAudience = true,
            ValidAudience = audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(signingKeyBytes),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<MonicaDbContext>();
    if (databaseProvider.Equals("Sqlite", StringComparison.OrdinalIgnoreCase))
    {
        await db.Database.EnsureCreatedAsync();
    }
    else
    {
        await db.Database.MigrateAsync();
    }

    var adminUsername = builder.Configuration["BootstrapAdmin:Username"]?.Trim().ToLowerInvariant();
    var adminPassword = builder.Configuration["BootstrapAdmin:Password"];
    var adminExists = await db.AccountCredentials.AnyAsync(account => account.Role == UserRoles.Admin);
    if (!adminExists)
    {
        if (string.IsNullOrWhiteSpace(adminUsername) || adminUsername.Length > 100 ||
            string.IsNullOrWhiteSpace(adminPassword) || adminPassword.Length < 12)
        {
            throw new InvalidOperationException("Set BootstrapAdmin:Username and a BootstrapAdmin:Password of at least 12 characters before first startup.");
        }

        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<AccountCredential>>();
        var admin = new AccountCredential
        {
            Id = Guid.NewGuid().ToString("N"),
            Username = adminUsername,
            Role = UserRoles.Admin,
            DisplayName = "Administrator",
            Active = true,
        };
        admin.PasswordHash = hasher.HashPassword(admin, adminPassword);
        db.AccountCredentials.Add(admin);
        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            if (!await db.AccountCredentials.AsNoTracking().AnyAsync(account => account.Role == UserRoles.Admin))
            {
                throw;
            }
        }
    }
}

app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapAuthEndpoints(issuer, audience, signingKeyBytes);
app.MapSocietyEndpoints();

app.Run();

public partial class Program;
