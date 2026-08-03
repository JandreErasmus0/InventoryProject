using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace InventoryApp.Api.Migrations
{
    /// <inheritdoc />
    public partial class EnableRowLevelSecurity : Migration
    {
        // Tables that live in the public schema and are therefore exposed via
        // Supabase's PostgREST API. Enabling RLS with no policies denies access to
        // the anon/authenticated roles (the public API), while the table-owner
        // role used by our C# API bypasses RLS and keeps working.
        private static readonly string[] Tables =
        {
            "Items",
            "Recipes",
            "RecipeComponents",
            "__EFMigrationsHistory",
        };

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var table in Tables)
            {
                migrationBuilder.Sql($"ALTER TABLE \"{table}\" ENABLE ROW LEVEL SECURITY;");
            }
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            foreach (var table in Tables)
            {
                migrationBuilder.Sql($"ALTER TABLE \"{table}\" DISABLE ROW LEVEL SECURITY;");
            }
        }
    }
}
