using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Monica.Api.Data;

public sealed class MonicaDbContextFactory : IDesignTimeDbContextFactory<MonicaDbContext>
{
    public MonicaDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<MonicaDbContext>();
        if (args.Contains("--sqlserver", StringComparer.OrdinalIgnoreCase))
        {
            options.UseSqlServer("Server=localhost;Database=Monica;Trusted_Connection=True;TrustServerCertificate=True");
        }
        else
        {
            options.UseSqlite("Data Source=App_Data/monica.db");
        }

        return new MonicaDbContext(options.Options);
    }
}
