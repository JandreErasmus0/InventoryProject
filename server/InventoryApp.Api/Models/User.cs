namespace InventoryApp.Api.Models;

/// <summary>Access levels, from least to most privileged.</summary>
public enum UserRole
{
    /// <summary>Read-only: view inventory, recipes, and the build planner.</summary>
    Viewer = 0,

    /// <summary>Viewer plus the ability to update item stock counts.</summary>
    Staff = 1,

    /// <summary>Full control: manage items, recipes, and users.</summary>
    Admin = 2,
}

/// <summary>An application user who can sign in.</summary>
public class User
{
    public int Id { get; set; }

    /// <summary>Optional email login. At least one of Email/Username is set.</summary>
    public string? Email { get; set; }

    /// <summary>Optional username login. At least one of Email/Username is set.</summary>
    public string? Username { get; set; }

    public string DisplayName { get; set; } = string.Empty;

    /// <summary>Hashed password (never the plain text). Not serialized to clients.</summary>
    public string PasswordHash { get; set; } = string.Empty;

    public UserRole Role { get; set; } = UserRole.Viewer;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
