using System.Text.Json.Serialization;

namespace InventoryApp.Api.Models;

/// <summary>
/// One line of a recipe's bill of materials: how much of a given item is needed
/// to build one unit (well, one <see cref="Recipe.OutputQuantity"/>) of the recipe.
/// </summary>
public class RecipeComponent
{
    public int Id { get; set; }

    public int RecipeId { get; set; }
    [JsonIgnore] public Recipe? Recipe { get; set; }

    /// <summary>The stock item consumed by this line.</summary>
    public int ItemId { get; set; }
    public Item? Item { get; set; }

    /// <summary>Quantity of the item required per build.</summary>
    public decimal QuantityRequired { get; set; }

    /// <summary>
    /// Reserved for future sub-assembly support: if set, this component is itself
    /// a built recipe rather than a raw item. Not used yet.
    /// </summary>
    public int? ChildRecipeId { get; set; }
    public Recipe? ChildRecipe { get; set; }
}
