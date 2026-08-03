using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace InventoryApp.Api.Data;

/// <summary>
/// Used only by the EF Core CLI (e.g. `dotnet ef migrations add`) at design time.
/// Migration generation builds the model but does not open a connection, so a
/// placeholder connection string is enough. The real connection string used at
/// runtime comes from configuration (see Program.cs).
/// </summary>
public class DesignTimeDbContextFactory : IDesignTimeDbContextFactory<AppDbContext>
{
    public AppDbContext CreateDbContext(string[] args)
    {
        var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Default")
            ?? "Host=localhost;Port=54322;Database=postgres;Username=postgres;Password=postgres";

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseNpgsql(connectionString)
            .Options;

        return new AppDbContext(options);
    }
}
