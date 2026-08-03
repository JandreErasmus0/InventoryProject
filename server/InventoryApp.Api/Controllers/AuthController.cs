using System.Security.Claims;
using InventoryApp.Api.Auth;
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
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _tokens;
    private readonly IPasswordHasher<User> _hasher;

    public AuthController(AppDbContext db, TokenService tokens, IPasswordHasher<User> hasher)
    {
        _db = db;
        _tokens = tokens;
        _hasher = hasher;
    }

    [HttpPost("login")]
    [AllowAnonymous]
    public async Task<ActionResult<LoginResponse>> Login(LoginRequest request)
    {
        // The identifier can be either an email or a username (stored lower-cased).
        var id = (request.Identifier ?? string.Empty).Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == id || u.Username == id);

        // Verify password. Use the same generic error whether the user exists or
        // not, so we don't reveal which accounts are registered.
        var ok = user is not null &&
                 _hasher.VerifyHashedPassword(user, user.PasswordHash, request.Password ?? "")
                     != PasswordVerificationResult.Failed;
        if (!ok || user is null)
            return Unauthorized(new { message = "Invalid credentials." });

        var (token, _) = _tokens.CreateToken(user);
        return new LoginResponse(token, new UserDto(user.Id, user.Email, user.Username, user.DisplayName, user.Role));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<UserDto>> Me()
    {
        var id = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Sub)
            ?? "0");
        var user = await _db.Users.FindAsync(id);
        return user is null
            ? NotFound()
            : new UserDto(user.Id, user.Email, user.Username, user.DisplayName, user.Role);
    }
}
