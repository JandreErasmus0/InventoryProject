using InventoryApp.Api.Data;
using InventoryApp.Api.Dtos;
using InventoryApp.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // any signed-in user (Viewer+) can read; write actions are restricted below
public class ItemsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ItemsController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Item>>> GetAll()
        => await _db.Items.OrderBy(i => i.Name).ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Item>> Get(int id)
    {
        var item = await _db.Items.FindAsync(id);
        return item is null ? NotFound() : item;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Item>> Create(ItemInput input)
    {
        var item = new Item
        {
            Name = input.Name.Trim(),
            Unit = string.IsNullOrWhiteSpace(input.Unit) ? "each" : input.Unit.Trim(),
            QuantityInStock = input.QuantityInStock,
            ReorderLevel = input.ReorderLevel,
            Notes = input.Notes,
        };
        _db.Items.Add(item);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Item>> Update(int id, ItemInput input)
    {
        var item = await _db.Items.FindAsync(id);
        if (item is null) return NotFound();

        item.Name = input.Name.Trim();
        item.Unit = string.IsNullOrWhiteSpace(input.Unit) ? "each" : input.Unit.Trim();
        item.QuantityInStock = input.QuantityInStock;
        item.ReorderLevel = input.ReorderLevel;
        item.Notes = input.Notes;

        await _db.SaveChangesAsync();
        return item;
    }

    /// <summary>
    /// Update only the stock count. Available to Staff (who cannot edit other
    /// item fields) as well as Admins.
    /// </summary>
    [HttpPatch("{id:int}/stock")]
    [Authorize(Roles = "Staff,Admin")]
    public async Task<ActionResult<Item>> UpdateStock(int id, StockUpdate input)
    {
        var item = await _db.Items.FindAsync(id);
        if (item is null) return NotFound();
        if (input.QuantityInStock < 0)
            return BadRequest(new { message = "Stock cannot be negative." });

        item.QuantityInStock = input.QuantityInStock;
        await _db.SaveChangesAsync();
        return item;
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var item = await _db.Items.FindAsync(id);
        if (item is null) return NotFound();

        var usedBy = await _db.RecipeComponents
            .Where(c => c.ItemId == id)
            .Select(c => c.Recipe!.Name)
            .Distinct()
            .ToListAsync();
        if (usedBy.Count > 0)
            return Conflict(new { message = $"Item is used by recipe(s): {string.Join(", ", usedBy)}" });

        _db.Items.Remove(item);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
