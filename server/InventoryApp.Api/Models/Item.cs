namespace InventoryApp.Api.Models;

/// <summary>
/// A raw inventory item that is kept in stock and consumed by recipes
/// (e.g. a steel plate or a bolt).
/// </summary>
public class Item
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    /// <summary>Unit of measure, e.g. "each", "kg", "litre".</summary>
    public string Unit { get; set; } = "each";

    /// <summary>How much is currently in stock.</summary>
    public decimal QuantityInStock { get; set; }

    /// <summary>Optional threshold below which the item should be reordered.</summary>
    public decimal? ReorderLevel { get; set; }

    public string? Notes { get; set; }
}
