using Ars.Api.Data;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore.Storage;

namespace Ars.Api.Repositories;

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
