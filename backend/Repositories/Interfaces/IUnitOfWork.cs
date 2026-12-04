using Microsoft.EntityFrameworkCore.Storage;

namespace Ars.Api.Repositories.Interfaces;

public interface IUnitOfWork
{
    Task<int> SaveChangesAsync();
    Task<IDbContextTransaction> BeginTransactionAsync();
}
