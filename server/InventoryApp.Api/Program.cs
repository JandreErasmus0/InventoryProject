using InventoryApp.Api.Data;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
        // Entities have parent/child navigation properties (Recipe <-> Components);
        // ignore reference cycles instead of throwing when serializing them.
        options.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);
builder.Services.AddOpenApi();

// Database: PostgreSQL (Supabase). The connection string comes from configuration
// (ConnectionStrings:Default) or the ConnectionStrings__Default env var. Locally
// this points at the local Supabase stack; in production, at hosted Supabase.
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "No 'Default' connection string configured. Set ConnectionStrings:Default " +
        "(user secrets locally, or the ConnectionStrings__Default env var in production).");
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// Allow the React dev server (and any configured origins) to call the API.
const string CorsPolicy = "frontend";
var allowedOrigins = builder.Configuration.GetSection("AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:5173" };
builder.Services.AddCors(options =>
    options.AddPolicy(CorsPolicy, policy =>
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

var app = builder.Build();

// In development, apply migrations on startup so the local DB is always ready.
// In production, the schema is deployed by Supabase's GitHub integration
// (SQL in supabase/migrations), so the app does not migrate on its own.
if (app.Environment.IsDevelopment())
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors(CorsPolicy);
app.UseAuthorization();
app.MapControllers();

app.Run();
