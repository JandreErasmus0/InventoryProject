using InventoryApp.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly AppDbContext _db;

    public HealthController(AppDbContext db) => _db = db;

    /// <summary>Liveness check for the API itself.</summary>
    [HttpGet]
    public IActionResult Get() => Ok(new { status = "ok" });

    /// <summary>
    /// Verifies the database is reachable. Only opens a connection (SELECT 1);
    /// it does not read or change any data or schema.
    /// </summary>
    [HttpGet("db")]
    public async Task<IActionResult> Database()
    {
        try
        {
            var canConnect = await _db.Database.CanConnectAsync();
            var server = _db.Database.GetDbConnection().DataSource;
            return canConnect
                ? Ok(new { database = "up", server })
                : StatusCode(503, new { database = "unreachable", server });
        }
        catch (Exception ex)
        {
            return StatusCode(503, new { database = "error", message = ex.Message });
        }
    }
}
