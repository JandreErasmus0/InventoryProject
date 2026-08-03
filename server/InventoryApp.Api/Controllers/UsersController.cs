using System.Security.Claims;
using InventoryApp.Api.Data;
using InventoryApp.Api.Dtos;
using InventoryApp.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace InventoryApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IPasswordHasher<User> _hasher;

    public UsersController(AppDbContext db, IPasswordHasher<User> hasher)
    {
        _db = db;
        _hasher = hasher;
    }

    private int CurrentUserId =>
        int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)
            ?? "0");

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserDto>>> GetAll()
        => await _db.Users
            .OrderBy(u => u.DisplayName)
            .Select(u => new UserDto(u.Id, u.Email, u.Username, u.DisplayName, u.Role))
            .ToListAsync();

    [HttpPost]
    public async Task<ActionResult<UserDto>> Create(CreateUserRequest request)
    {
        // Both identifiers are optional, but at least one is required. Stored lower-cased.
        var email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim().ToLowerInvariant();
        var username = string.IsNullOrWhiteSpace(request.Username) ? null : request.Username.Trim().ToLowerInvariant();

        if (email is null && username is null)
            return BadRequest(new { message = "Provide an email or a username." });
        if (email is not null && !email.Contains('@'))
            return BadRequest(new { message = "That doesn't look like a valid email." });
        if (username is not null && username.Contains('@'))
            return BadRequest(new { message = "Username cannot contain '@'." });
        if ((request.Password ?? "").Length < 8)
            return BadRequest(new { message = "Password must be at least 8 characters." });
        if (email is not null && await _db.Users.AnyAsync(u => u.Email == email))
            return Conflict(new { message = "A user with that email already exists." });
        if (username is not null && await _db.Users.AnyAsync(u => u.Username == username))
            return Conflict(new { message = "A user with that username already exists." });

        // Display name defaults to the username or the email's local part if omitted.
        var displayName = string.IsNullOrWhiteSpace(request.DisplayName)
            ? (username ?? email!.Split('@')[0])
            : request.DisplayName.Trim();

        var user = new User
        {
            Email = email,
            Username = username,
            DisplayName = displayName,
            Role = request.Role,
        };
        user.PasswordHash = _hasher.HashPassword(user, request.Password!);

        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { id = user.Id },
            new UserDto(user.Id, user.Email, user.Username, user.DisplayName, user.Role));
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<UserDto>> Update(int id, UpdateUserRequest request)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();

        // Prevent demoting the last remaining admin (which would lock everyone out
        // of user management).
        if (user.Role == UserRole.Admin && request.Role != UserRole.Admin)
        {
            var adminCount = await _db.Users.CountAsync(u => u.Role == UserRole.Admin);
            if (adminCount <= 1)
                return Conflict(new { message = "Cannot remove the last admin." });
        }

        if (!string.IsNullOrWhiteSpace(request.DisplayName))
            user.DisplayName = request.DisplayName.Trim();
        user.Role = request.Role;

        await _db.SaveChangesAsync();
        return new UserDto(user.Id, user.Email, user.Username, user.DisplayName, user.Role);
    }

    [HttpPost("{id:int}/password")]
    public async Task<IActionResult> SetPassword(int id, SetPasswordRequest request)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();
        if ((request.Password ?? "").Length < 8)
            return BadRequest(new { message = "Password must be at least 8 characters." });

        user.PasswordHash = _hasher.HashPassword(user, request.Password!);
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null) return NotFound();
        if (id == CurrentUserId)
            return Conflict(new { message = "You cannot delete your own account." });
        if (user.Role == UserRole.Admin &&
            await _db.Users.CountAsync(u => u.Role == UserRole.Admin) <= 1)
            return Conflict(new { message = "Cannot delete the last admin." });

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
