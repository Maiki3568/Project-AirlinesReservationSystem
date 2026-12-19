// Authentication service handling registration, password hashing, and JWT issuance.
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Ars.Api.Services;

/// <summary>
/// Manages customer registration, credential verification, and role-scoped JWT token generation.
/// </summary>
public class AuthService : IAuthService
{
    private readonly ArsDbContext _db;
    private readonly IUserRepository _userRepo;
    private readonly IUnitOfWork _uow;
    private readonly IConfiguration _config;
    private readonly PasswordHasher<UserAccount> _hasher = new();

    public AuthService(ArsDbContext db, IUserRepository userRepo, IUnitOfWork uow, IConfiguration config)
    {
        _db = db;
        _userRepo = userRepo;
        _uow = uow;
        _config = config;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto)
    {
        var userId = dto.UserId.Trim();
        if (string.IsNullOrWhiteSpace(userId))
        {
            throw new ArgumentException("UserId is required.");
        }

        if (dto.Sex is not ("Male" or "Female" or "Other"))
        {
            throw new ArgumentException("Sex must be Male, Female, or Other.");
        }

        var existing = await _userRepo.GetUserWithRolesAsync(userId);
        if (existing != null)
        {
            throw new InvalidOperationException($"User ID '{userId}' is already registered.");
        }

        var account = new UserAccount
        {
            UserId = userId,
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            Email = dto.Email.Trim(),
            Phone = dto.Phone.Trim()
        };
        account.PasswordHash = _hasher.HashPassword(account, dto.Password);

        var rawDigits = new string((dto.PreferredCardNumber ?? string.Empty).Where(char.IsDigit).ToArray());
        var maskedCard = rawDigits.Length >= 4 ? $"**** **** **** {rawDigits[^4..]}" : string.Empty;

        var customer = new Customer
        {
            UserId = userId,
            Address = dto.Address.Trim(),
            Sex = dto.Sex,
            Age = dto.Age,
            PreferredCardNumber = maskedCard,
            SkyMiles = 0
        };

        await using var tx = await _uow.BeginTransactionAsync();
        await _db.UserAccounts.AddAsync(account);
        await _db.Customers.AddAsync(customer);
        await _uow.SaveChangesAsync();
        await tx.CommitAsync();

        account.Customer = customer;
        return BuildAuthResponse(account);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
    {
        var user = await _userRepo.FindByUserIdOrEmailAsync(dto.UserIdOrEmail);
        if (user == null)
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        var verifyResult = _hasher.VerifyHashedPassword(user, user.PasswordHash, dto.Password);
        if (verifyResult == PasswordVerificationResult.Failed)
        {
            throw new UnauthorizedAccessException("Invalid credentials.");
        }

        return BuildAuthResponse(user);
    }

    public async Task<UserInfoDto> GetCurrentUserAsync(string userId)
    {
        var user = await _userRepo.GetUserWithRolesAsync(userId)
            ?? throw new KeyNotFoundException("User not found.");
        return MapUserInfo(user);
    }

    private AuthResponseDto BuildAuthResponse(UserAccount user)
    {
        var info = MapUserInfo(user);
        var key = _config["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key is missing.");
        var issuer = _config["Jwt:Issuer"] ?? "JetlyArsApi";
        var audience = _config["Jwt:Audience"] ?? "JetlyArsClient";
        var expireMinutes = int.TryParse(_config["Jwt:ExpireMinutes"], out var m) ? m : 480;

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId),
            new(JwtRegisteredClaimNames.Sub, user.UserId),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, $"{user.FirstName} {user.LastName}")
        };

        foreach (var role in info.Roles)
        {
            claims.Add(new Claim(ClaimTypes.Role, role));
        }

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key));
        var credentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expireMinutes);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        return new AuthResponseDto
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            ExpiresAt = expiresAt,
            User = info
        };
    }

    public static UserInfoDto MapUserInfo(UserAccount user)
    {
        var roles = new List<string>();
        if (user.Customer != null) roles.Add("Customer");
        if (user.Clerk != null) roles.Add("Clerk");
        if (user.Administrator != null) roles.Add("Administrator");

        return new UserInfoDto
        {
            UserId = user.UserId,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email,
            Phone = user.Phone,
            Roles = roles,
            SkyMiles = user.Customer?.SkyMiles
        };
    }
}
