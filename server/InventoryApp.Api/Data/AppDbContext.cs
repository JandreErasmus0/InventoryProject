using InventoryApp.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Item> Items => Set<Item>();
    public DbSet<Recipe> Recipes => Set<Recipe>();
    public DbSet<RecipeComponent> RecipeComponents => Set<RecipeComponent>();
    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Item>(e =>
        {
            e.Property(i => i.Name).IsRequired().HasMaxLength(200);
            e.Property(i => i.Unit).IsRequired().HasMaxLength(50);
            e.Property(i => i.QuantityInStock).HasPrecision(18, 3);
            e.Property(i => i.ReorderLevel).HasPrecision(18, 3);
        });

        modelBuilder.Entity<Recipe>(e =>
        {
            e.Property(r => r.Name).IsRequired().HasMaxLength(200);
            e.Property(r => r.OutputQuantity).HasPrecision(18, 3);
        });

        modelBuilder.Entity<User>(e =>
        {
            // Email and Username are both optional but each unique when present.
            // Postgres treats NULLs as distinct, so multiple users may omit either.
            e.Property(u => u.Email).HasMaxLength(256);
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Username).HasMaxLength(100);
            e.HasIndex(u => u.Username).IsUnique();
            e.Property(u => u.DisplayName).IsRequired().HasMaxLength(200);
            e.Property(u => u.PasswordHash).IsRequired();
            // Store the role as its name ("Admin"/"Staff"/"Viewer") for readability.
            e.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
        });

        modelBuilder.Entity<RecipeComponent>(e =>
        {
            e.Property(c => c.QuantityRequired).HasPrecision(18, 3);

            e.HasOne(c => c.Recipe)
                .WithMany(r => r.Components)
                .HasForeignKey(c => c.RecipeId)
                .OnDelete(DeleteBehavior.Cascade);

            e.HasOne(c => c.Item)
                .WithMany()
                .HasForeignKey(c => c.ItemId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(c => c.ChildRecipe)
                .WithMany()
                .HasForeignKey(c => c.ChildRecipeId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }
}
