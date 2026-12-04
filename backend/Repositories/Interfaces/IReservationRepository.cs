using Ars.Api.Models;

namespace Ars.Api.Repositories.Interfaces;

public interface IReservationRepository
{
    Task<Reservation?> GetByIdWithDetailsAsync(int reservationId);
    Task<Reservation?> GetByCodeWithDetailsAsync(string code);
    Task<List<Reservation>> GetByUserIdWithDetailsAsync(string userId, string? status = null);
    Task<List<Reservation>> GetAllWithDetailsAsync(string? search = null, string? status = null);
}
