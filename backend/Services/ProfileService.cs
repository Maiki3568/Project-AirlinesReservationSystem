// Customer profile retrieval and update service enforcing masked card reference handling.
using Ars.Api.DTOs;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;

namespace Ars.Api.Services;

/// <summary>
/// Reads and updates authenticated customer profile details and SkyMiles balance view.
/// </summary>
public class ProfileService : IProfileService
{
    private readonly IUserRepository _userRepo;
    private readonly IUnitOfWork _uow;

    public ProfileService(IUserRepository userRepo, IUnitOfWork uow)
    {
        _userRepo = userRepo;
        _uow = uow;
    }

    public async Task<CustomerProfileDto> GetProfileAsync(string userId)
    {
        var user = await _userRepo.GetUserWithRolesAsync(userId);
        if (user?.Customer == null)
        {
            throw new KeyNotFoundException("Customer profile not found.");
        }

        return MapProfile(user);
    }

    public async Task<CustomerProfileDto> UpdateProfileAsync(string userId, UpdateProfileDto dto)
    {
        if (dto.Sex is not ("Male" or "Female" or "Other"))
        {
            throw new ArgumentException("Sex must be Male, Female, or Other.");
        }

        var user = await _userRepo.GetUserWithRolesAsync(userId);
        if (user?.Customer == null)
        {
            throw new KeyNotFoundException("Customer profile not found.");
        }

        user.FirstName = dto.FirstName.Trim();
        user.LastName = dto.LastName.Trim();
        user.Email = dto.Email.Trim();
        user.Phone = dto.Phone.Trim();
        user.Customer.Address = dto.Address.Trim();
        user.Customer.Sex = dto.Sex;
        user.Customer.Age = dto.Age;
        var rawCard = (dto.PreferredCardNumber ?? string.Empty).Trim();
        if (!string.IsNullOrEmpty(rawCard))
        {
            var digits = new string(rawCard.Where(char.IsDigit).ToArray());
            if (digits.Length >= 4)
            {
                user.Customer.PreferredCardNumber = $"**** **** **** {digits[^4..]}";
            }
        }

        await _uow.SaveChangesAsync();
        return MapProfile(user);
    }

    private static CustomerProfileDto MapProfile(Models.UserAccount user)
    {
        var c = user.Customer!;
        return new CustomerProfileDto
        {
            UserId = user.UserId,
            FirstName = user.FirstName,
            LastName = user.LastName,
            Email = user.Email,
            Phone = user.Phone,
            Address = c.Address,
            Sex = c.Sex,
            Age = c.Age,
            PreferredCardNumber = c.PreferredCardNumber,
            SkyMiles = c.SkyMiles
        };
    }
}
