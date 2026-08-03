using InventoryApp.Api.Data;
using InventoryApp.Api.Dtos;
using InventoryApp.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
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

    [HttpDelete("{id:int}")]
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
