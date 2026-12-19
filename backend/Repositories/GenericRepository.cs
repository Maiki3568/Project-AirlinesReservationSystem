// Reusable EF Core CRUD repository base for straightforward entity persistence.
using System.Linq.Expressions;
using Ars.Api.Data;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Repositories;

/// <summary>
/// Encapsulates standard EF Core DbSet operations for entities without custom eager-loading graphs.
/// </summary>
public class GenericRepository<T> : IGenericRepository<T> where T : class
{
    protected readonly ArsDbContext _db;
    protected readonly DbSet<T> _set;

    public GenericRepository(ArsDbContext db)
    {
        _db = db;
        _set = db.Set<T>();
    }

    public async Task<T?> GetByIdAsync(object id) => await _set.FindAsync(id);
    public async Task<List<T>> GetAllAsync() => await _set.ToListAsync();
    public async Task<List<T>> FindAsync(Expression<Func<T, bool>> predicate) => await _set.Where(predicate).ToListAsync();
    public async Task AddAsync(T entity) => await _set.AddAsync(entity);
    public void Update(T entity) => _set.Update(entity);
    public void Remove(T entity) => _set.Remove(entity);
}
