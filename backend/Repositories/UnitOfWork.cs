// Coordinates atomic EF Core saves and explicit database transactions across repositories.
using Ars.Api.Data;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore.Storage;

namespace Ars.Api.Repositories;

/// <summary>
/// Wraps DbContext SaveChangesAsync and transaction boundaries for multi-step booking workflows.
/// </summary>
public class UnitOfWork : IUnitOfWork
{
    private readonly ArsDbContext _db;

    public UnitOfWork(ArsDbContext db)
    {
        _db = db;
    }

    public async Task<int> SaveChangesAsync() => await _db.SaveChangesAsync();
    public async Task<IDbContextTransaction> BeginTransactionAsync() => await _db.Database.BeginTransactionAsync();
}
