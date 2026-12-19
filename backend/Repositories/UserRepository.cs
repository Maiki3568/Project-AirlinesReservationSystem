// User account lookup repository including role-table joins (Customer, Administrator, Clerk).
using Ars.Api.Data;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Repositories;

/// <summary>
/// Resolves user accounts by UserId or unique email while eagerly loading role records.
/// </summary>
public class UserRepository : IUserRepository
{
    private readonly ArsDbContext _db;

    public UserRepository(ArsDbContext db)
    {
        _db = db;
    }

    public async Task<UserAccount?> GetUserWithRolesAsync(string userId)
    {
        return await _db.UserAccounts
            .Include(u => u.Customer)
            .Include(u => u.Administrator)
            .Include(u => u.Clerk)
            .FirstOrDefaultAsync(u => u.UserId == userId);
    }

    public async Task<UserAccount?> FindByUserIdOrEmailAsync(string userIdOrEmail)
    {
        var term = userIdOrEmail.Trim();
        var byId = await _db.UserAccounts
            .Include(u => u.Customer)
            .Include(u => u.Administrator)
            .Include(u => u.Clerk)
            .FirstOrDefaultAsync(u => u.UserId.ToLower() == term.ToLower());

        if (byId != null)
        {
            return byId;
        }

        var emailMatches = await _db.UserAccounts
            .Include(u => u.Customer)
            .Include(u => u.Administrator)
            .Include(u => u.Clerk)
            .Where(u => u.Email.ToLower() == term.ToLower())
            .Take(2)
            .ToListAsync();

        return emailMatches.Count == 1 ? emailMatches[0] : null;
    }

    public async Task<List<UserAccount>> GetAllUsersWithRolesAsync()
    {
        return await _db.UserAccounts
            .Include(u => u.Customer)
            .Include(u => u.Administrator)
            .Include(u => u.Clerk)
            .OrderBy(u => u.UserId)
            .ToListAsync();
    }
}
