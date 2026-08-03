namespace InventoryApp.Api.Models;

/// <summary>
/// A product that can be built (e.g. a "1100L diesel cart"), together with the
/// list of components it consumes.
/// </summary>
public class Recipe
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>
    /// How many finished units one build produces. Usually 1, but allows recipes
    /// that yield a batch (e.g. one build makes 10 brackets).
    /// </summary>
    public decimal OutputQuantity { get; set; } = 1;

    public List<RecipeComponent> Components { get; set; } = new();
}
