// Read queries for flight schedules and seat inventories with full route and city graphs.
using Ars.Api.Data;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Repositories;

/// <summary>
/// Loads bookable schedules and seat tiers, filtering out cancelled, departed, arrived, or past flights.
/// </summary>
public class FlightRepository : IFlightRepository
{
    private readonly ArsDbContext _db;

    public FlightRepository(ArsDbContext db)
    {
        _db = db;
    }

    public async Task<List<FlightSchedule>> GetSchedulesByDateRangeAsync(DateOnly startDate, DateOnly endDate)
    {
        var nowUtc = DateTime.UtcNow;
        return await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories).ThenInclude(i => i.CabinClass)
            .Include(s => s.SeatInventories).ThenInclude(i => i.SmokingOption)
            .Where(s =>
                s.FlightDate >= startDate &&
                s.FlightDate <= endDate &&
                s.Flight.IsOperational &&
                s.Status != "Cancelled" &&
                s.Status != "Departed" &&
                s.Status != "Arrived" &&
                (s.CurrentDeparture ?? s.ScheduledDeparture) > nowUtc)
            .OrderBy(s => s.ScheduledDeparture)
            .ToListAsync();
    }

    public async Task<FlightSchedule?> GetScheduleWithDetailsAsync(int scheduleId)
    {
        return await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories).ThenInclude(i => i.CabinClass)
            .Include(s => s.SeatInventories).ThenInclude(i => i.SmokingOption)
            .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId);
    }

    public async Task<FlightSchedule?> GetScheduleByFlightNumberAndDateAsync(string flightNumber, DateOnly flightDate)
    {
        var normalized = flightNumber.Trim().ToUpperInvariant();
        return await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories).ThenInclude(i => i.CabinClass)
            .Include(s => s.SeatInventories).ThenInclude(i => i.SmokingOption)
            .FirstOrDefaultAsync(s => s.Flight.FlightNumber.ToUpper() == normalized && s.FlightDate == flightDate);
    }

    public async Task<List<SeatInventory>> GetInventoriesByIdsAsync(IEnumerable<int> inventoryIds)
    {
        var ids = inventoryIds.Distinct().ToList();
        return await _db.SeatInventories
            .Include(i => i.CabinClass)
            .Include(i => i.SmokingOption)
            .Include(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Where(i => ids.Contains(i.InventoryId))
            .ToListAsync();
    }
}
