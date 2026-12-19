using Microsoft.EntityFrameworkCore;
using Monica.Api.Models;

namespace Monica.Api.Data;

public sealed class MonicaDbContext(DbContextOptions<MonicaDbContext> options) : DbContext(options)
{
    public DbSet<SocietySnapshot> SocietySnapshots => Set<SocietySnapshot>();
    public DbSet<AccountCredential> AccountCredentials => Set<AccountCredential>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<SocietySnapshot>(entity =>
        {
            entity.HasKey(snapshot => snapshot.Id);
            entity.Property(snapshot => snapshot.Id).ValueGeneratedNever();
            entity.Property(snapshot => snapshot.Payload).IsRequired();
            entity.Property(snapshot => snapshot.Revision).IsConcurrencyToken();
        });

        modelBuilder.Entity<AccountCredential>(entity =>
        {
            entity.HasKey(account => account.Id);
            entity.HasIndex(account => account.Username).IsUnique();
            entity.Property(account => account.Username).HasMaxLength(100).IsRequired();
            entity.Property(account => account.PasswordHash).IsRequired();
            entity.Property(account => account.Role).HasMaxLength(20).IsRequired();
            entity.Property(account => account.DisplayName).HasMaxLength(120).IsRequired();
            entity.Property(account => account.Phone).HasMaxLength(40).IsRequired();
        });
    }
}
