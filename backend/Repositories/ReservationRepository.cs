// Reservation query repository eager-loading customer, legs, schedules, routes, and payment ledger.
using Ars.Api.Data;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Repositories;

/// <summary>
/// Provides detailed reservation lookups by internal ID, PNR/blocking/cancellation code, or owner.
/// </summary>
public class ReservationRepository : IReservationRepository
{
    private readonly ArsDbContext _db;

    public ReservationRepository(ArsDbContext db)
    {
        _db = db;
    }

    private IQueryable<Reservation> BaseQuery()
    {
        return _db.Reservations
            .Include(r => r.Customer).ThenInclude(c => c.UserAccount)
            .Include(r => r.Promotion)
            .Include(r => r.ReservationPassengerTypes).ThenInclude(rpt => rpt.PassengerType)
            .Include(r => r.Payments)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.CabinClass)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.SmokingOption)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(rt => rt.OriginCity)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(rt => rt.DestinationCity);
    }

    public async Task<Reservation?> GetByIdWithDetailsAsync(int reservationId)
    {
        return await BaseQuery().FirstOrDefaultAsync(r => r.ReservationId == reservationId);
    }

    public async Task<Reservation?> GetByCodeWithDetailsAsync(string code)
    {
        var normalized = code.Trim().ToUpperInvariant();
        return await BaseQuery().FirstOrDefaultAsync(r =>
            (r.BlockingNumber != null && r.BlockingNumber.ToUpper() == normalized) ||
            (r.ConfirmationNumber != null && r.ConfirmationNumber.ToUpper() == normalized) ||
            (r.CancellationNumber != null && r.CancellationNumber.ToUpper() == normalized));
    }

    public async Task<List<Reservation>> GetByUserIdWithDetailsAsync(string userId, string? status = null)
    {
        var query = BaseQuery().Where(r => r.UserId == userId);
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status);
        }
        return await query.OrderByDescending(r => r.BookingDate).ToListAsync();
    }

    public async Task<List<Reservation>> GetAllWithDetailsAsync(string? search = null, string? status = null)
    {
        var query = BaseQuery();
        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status);
        }
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(r =>
                r.UserId.ToLower().Contains(term) ||
                (r.BlockingNumber != null && r.BlockingNumber.ToLower().Contains(term)) ||
                (r.ConfirmationNumber != null && r.ConfirmationNumber.ToLower().Contains(term)) ||
                (r.CancellationNumber != null && r.CancellationNumber.ToLower().Contains(term)) ||
                (r.Customer.UserAccount.FirstName + " " + r.Customer.UserAccount.LastName).ToLower().Contains(term));
        }
        return await query.OrderByDescending(r => r.BookingDate).ToListAsync();
    }
}
