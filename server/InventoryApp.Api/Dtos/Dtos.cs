using InventoryApp.Api.Models;

namespace InventoryApp.Api.Dtos;

// ---- Items ----

public record ItemInput(
    string Name,
    string Unit,
    decimal QuantityInStock,
    decimal? ReorderLevel,
    string? Notes);

/// <summary>Stock-count-only update, usable by Staff (who cannot edit other fields).</summary>
public record StockUpdate(decimal QuantityInStock);

// ---- Auth & users ----

// Identifier is an email or a username.
public record LoginRequest(string Identifier, string Password);

public record UserDto(int Id, string? Email, string? Username, string DisplayName, UserRole Role);

public record LoginResponse(string Token, UserDto User);

public record CreateUserRequest(string? Email, string? Username, string? DisplayName, string Password, UserRole Role);

public record UpdateUserRequest(string DisplayName, UserRole Role);

public record SetPasswordRequest(string Password);

// ---- Recipes ----

public record RecipeComponentInput(int ItemId, decimal QuantityRequired);

public record RecipeInput(
    string Name,
    string? Description,
    decimal OutputQuantity,
    List<RecipeComponentInput> Components);

// ---- Build planning ----

/// <summary>Per-component breakdown for a requested build quantity.</summary>
public record ComponentPlan(
    int ItemId,
    string ItemName,
    string Unit,
    decimal RequiredPerBuild,
    decimal TotalRequired,
    decimal InStock,
    decimal Shortfall);

/// <summary>
/// Answer to "if I want to make N, what do I need to order?" plus the max I could
/// build right now from current stock.
/// </summary>
public record BuildPlan(
    int RecipeId,
    string RecipeName,
    decimal RequestedQuantity,
    decimal MaxBuildableNow,
    bool CanBuildRequested,
    List<ComponentPlan> Components);
