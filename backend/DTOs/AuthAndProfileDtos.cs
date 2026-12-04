using System.ComponentModel.DataAnnotations;

namespace Ars.Api.DTOs;

public class RegisterRequestDto
{
    [Required, MaxLength(30)]
    public string UserId { get; set; } = string.Empty;

    [Required, MinLength(6), MaxLength(100)]
    public string Password { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string FirstName { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string LastName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(100)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Address { get; set; } = string.Empty;

    [Required]
    public string Sex { get; set; } = string.Empty;

    [Range(1, 120)]
    public byte Age { get; set; }

    [Required, MinLength(12), MaxLength(19)]
    public string PreferredCardNumber { get; set; } = string.Empty;
}

public class LoginRequestDto
{
    [Required]
    public string UserIdOrEmail { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class AuthResponseDto
{
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public UserInfoDto User { get; set; } = null!;
}

public class UserInfoDto
{
    public string UserId { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public List<string> Roles { get; set; } = new();
    public int? SkyMiles { get; set; }
}

public class CustomerProfileDto
{
    public string UserId { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Sex { get; set; } = string.Empty;
    public byte Age { get; set; }
    public string PreferredCardNumber { get; set; } = string.Empty;
    public int SkyMiles { get; set; }
}

public class UpdateProfileDto
{
    [Required, MaxLength(50)]
    public string FirstName { get; set; } = string.Empty;

    [Required, MaxLength(50)]
    public string LastName { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(100)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Phone { get; set; } = string.Empty;

    [Required, MaxLength(200)]
    public string Address { get; set; } = string.Empty;

    [Required]
    public string Sex { get; set; } = string.Empty;

    [Range(1, 120)]
    public byte Age { get; set; }

    [Required, MinLength(12), MaxLength(19)]
    public string PreferredCardNumber { get; set; } = string.Empty;
}
