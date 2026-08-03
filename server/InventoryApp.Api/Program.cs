using System.Text;
using InventoryApp.Api.Auth;
using InventoryApp.Api.Data;
using InventoryApp.Api.Models;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Many hosts (Render, Cloud Run, etc.) inject the port to listen on via PORT.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(port))
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
    {
        // Entities have parent/child navigation properties (Recipe <-> Components);
        // ignore reference cycles instead of throwing when serializing them.
        options.JsonSerializerOptions.ReferenceHandler =
            System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
        // Serialize/accept enums (e.g. UserRole) as their names, not numbers.
        options.JsonSerializerOptions.Converters.Add(
            new System.Text.Json.Serialization.JsonStringEnumConverter());
    });
builder.Services.AddOpenApi();

// Database: PostgreSQL (Supabase). The connection string comes from configuration
// (ConnectionStrings:Default) or the ConnectionStrings__Default env var. Locally
// this points at the local Supabase stack; in production, at hosted Supabase.
var rawConnectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException(
        "No 'Default' connection string configured. Set ConnectionStrings:Default " +
        "(user secrets locally, or the ConnectionStrings__Default env var in production).");
var connectionString = ConnectionStringHelper.Normalize(rawConnectionString);
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(connectionString));

// Allow the frontend origin(s) to call the API. Comma-separated list in
// Cors:Origins (set Cors__Origins to the deployed frontend URL in production).
const string CorsPolicy = "frontend";
var allowedOrigins = (builder.Configuration["Cors:Origins"] ?? "http://localhost:5173")
    .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
builder.Services.AddCors(options =>
    options.AddPolicy(CorsPolicy, policy =>
        policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod()));

// Behind a hosting proxy that terminates TLS, honour X-Forwarded-* headers.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});

// ---- Authentication & authorization ----
var jwtOptions = new JwtOptions();
builder.Configuration.GetSection("Jwt").Bind(jwtOptions);
if (string.IsNullOrWhiteSpace(jwtOptions.Key) || jwtOptions.Key.Length < 32)
    throw new InvalidOperationException(
        "Jwt:Key must be set and at least 32 characters (user secrets locally, or the " +
        "Jwt__Key env var in production).");
builder.Services.AddSingleton(jwtOptions);
builder.Services.AddScoped<TokenService>();
builder.Services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = jwtOptions.Audience,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
        };
    });
builder.Services.AddAuthorization();

var app = builder.Build();

// Apply EF Core migrations on startup only when enabled. Defaults to on in
// Development (local DB is always ready) and off otherwise, since production
// schema is deployed by Supabase's GitHub integration (SQL in supabase/migrations).
// Override with the Database:AutoMigrate config key when needed (e.g. to point a
// local run at the prod DB purely to test connectivity without migrating it).
var autoMigrate = builder.Configuration.GetValue<bool?>("Database:AutoMigrate")
    ?? app.Environment.IsDevelopment();
if (autoMigrate)
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

// Seed an initial admin if there are no users yet and admin credentials are
// configured (Seed:AdminEmail / Seed:AdminPassword). Lets the very first login
// work locally and on a fresh production deploy. Safe to run every start-up: it
// no-ops once any user exists.
await SeedAdminAsync(app);

app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    // TLS is terminated at the hosting proxy in production, so only redirect
    // to HTTPS locally (avoids redirect loops behind the proxy).
    app.UseHttpsRedirection();
}

app.UseCors(CorsPolicy);
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

static async Task SeedAdminAsync(WebApplication app)
{
    var email = app.Configuration["Seed:AdminEmail"];
    var password = app.Configuration["Seed:AdminPassword"];
    if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        return;

    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    try
    {
        if (await db.Users.AnyAsync())
            return; // already have users; never overwrite

        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher<User>>();
        var admin = new User
        {
            Email = email.Trim().ToLowerInvariant(),
            DisplayName = "Administrator",
            Role = UserRole.Admin,
        };
        admin.PasswordHash = hasher.HashPassword(admin, password);
        db.Users.Add(admin);
        await db.SaveChangesAsync();
        logger.LogWarning("Seeded initial admin '{Email}'. Change the password after first login.", admin.Email);
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Admin seeding skipped (the Users table may not exist yet).");
    }
}
