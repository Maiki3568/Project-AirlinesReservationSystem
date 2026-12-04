using Ars.Api.Models;

namespace Ars.Api.Repositories.Interfaces;

public interface IUserRepository
{
    Task<UserAccount?> GetUserWithRolesAsync(string userId);
    Task<UserAccount?> FindByUserIdOrEmailAsync(string userIdOrEmail);
    Task<List<UserAccount>> GetAllUsersWithRolesAsync();
}
