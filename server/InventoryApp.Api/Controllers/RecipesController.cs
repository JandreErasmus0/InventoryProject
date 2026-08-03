using InventoryApp.Api.Data;
using InventoryApp.Api.Dtos;
using InventoryApp.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize] // any signed-in user can read/plan; create/edit/delete are Admin-only below
public class RecipesController : ControllerBase
{
    private readonly AppDbContext _db;

    public RecipesController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<Recipe>>> GetAll()
        => await _db.Recipes
            .Include(r => r.Components).ThenInclude(c => c.Item)
            .OrderBy(r => r.Name)
            .ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Recipe>> Get(int id)
    {
        var recipe = await _db.Recipes
            .Include(r => r.Components).ThenInclude(c => c.Item)
            .FirstOrDefaultAsync(r => r.Id == id);
        return recipe is null ? NotFound() : recipe;
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Recipe>> Create(RecipeInput input)
    {
        var error = await ValidateComponents(input);
        if (error is not null) return BadRequest(new { message = error });

        var recipe = new Recipe
        {
            Name = input.Name.Trim(),
            Description = input.Description,
            OutputQuantity = input.OutputQuantity <= 0 ? 1 : input.OutputQuantity,
            Components = input.Components.Select(c => new RecipeComponent
            {
                ItemId = c.ItemId,
                QuantityRequired = c.QuantityRequired,
            }).ToList(),
        };
        _db.Recipes.Add(recipe);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(Get), new { id = recipe.Id }, await Get(recipe.Id) is { Value: { } v } ? v : recipe);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<Recipe>> Update(int id, RecipeInput input)
    {
        var recipe = await _db.Recipes
            .Include(r => r.Components)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (recipe is null) return NotFound();

        var error = await ValidateComponents(input);
        if (error is not null) return BadRequest(new { message = error });

        recipe.Name = input.Name.Trim();
        recipe.Description = input.Description;
        recipe.OutputQuantity = input.OutputQuantity <= 0 ? 1 : input.OutputQuantity;

        // Replace the component set wholesale — simplest reliable approach.
        _db.RecipeComponents.RemoveRange(recipe.Components);
        recipe.Components = input.Components.Select(c => new RecipeComponent
        {
            ItemId = c.ItemId,
            QuantityRequired = c.QuantityRequired,
        }).ToList();

        await _db.SaveChangesAsync();
        var reloaded = await Get(id);
        return reloaded.Value!;
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var recipe = await _db.Recipes.FindAsync(id);
        if (recipe is null) return NotFound();
        _db.Recipes.Remove(recipe);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    /// <summary>
    /// "If I want to make <paramref name="quantity"/> units, what do I need to order?"
    /// Also reports the maximum number of units buildable from current stock.
    /// </summary>
    [HttpGet("{id:int}/plan")]
    public async Task<ActionResult<BuildPlan>> Plan(int id, [FromQuery] decimal quantity = 1)
    {
        if (quantity <= 0) return BadRequest(new { message = "quantity must be greater than 0." });

        var recipe = await _db.Recipes
            .Include(r => r.Components).ThenInclude(c => c.Item)
            .FirstOrDefaultAsync(r => r.Id == id);
        if (recipe is null) return NotFound();

        var output = recipe.OutputQuantity <= 0 ? 1 : recipe.OutputQuantity;

        // Whole builds needed to reach the requested number of finished units.
        var buildsNeeded = Math.Ceiling(quantity / output);

        // Max whole builds possible from current stock (min across all components).
        decimal? maxBuilds = null;
        var componentPlans = new List<ComponentPlan>();

        foreach (var c in recipe.Components)
        {
            var item = c.Item!;
            var totalRequired = c.QuantityRequired * buildsNeeded;
            var shortfall = Math.Max(0, totalRequired - item.QuantityInStock);

            componentPlans.Add(new ComponentPlan(
                ItemId: item.Id,
                ItemName: item.Name,
                Unit: item.Unit,
                RequiredPerBuild: c.QuantityRequired,
                TotalRequired: totalRequired,
                InStock: item.QuantityInStock,
                Shortfall: shortfall));

            if (c.QuantityRequired > 0)
            {
                var possible = Math.Floor(item.QuantityInStock / c.QuantityRequired);
                maxBuilds = maxBuilds is null ? possible : Math.Min(maxBuilds.Value, possible);
            }
        }

        // No components => nothing constrains the build.
        var maxBuildableUnits = (maxBuilds ?? buildsNeeded) * output;
        var canBuild = componentPlans.All(cp => cp.Shortfall == 0);

        return new BuildPlan(
            RecipeId: recipe.Id,
            RecipeName: recipe.Name,
            RequestedQuantity: quantity,
            MaxBuildableNow: maxBuildableUnits,
            CanBuildRequested: canBuild,
            Components: componentPlans);
    }

    private async Task<string?> ValidateComponents(RecipeInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Name))
            return "Name is required.";
        if (input.Components.Count == 0)
            return "A recipe needs at least one component.";

        var ids = input.Components.Select(c => c.ItemId).ToList();
        if (input.Components.Any(c => c.QuantityRequired <= 0))
            return "Every component quantity must be greater than 0.";
        if (ids.Distinct().Count() != ids.Count)
            return "The same item is listed more than once.";

        var existing = await _db.Items.Where(i => ids.Contains(i.Id)).Select(i => i.Id).ToListAsync();
        var missing = ids.Except(existing).ToList();
        if (missing.Count > 0)
            return $"Unknown item id(s): {string.Join(", ", missing)}.";

        return null;
    }
}
