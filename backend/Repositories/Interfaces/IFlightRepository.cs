using Ars.Api.Models;

namespace Ars.Api.Repositories.Interfaces;

public interface IFlightRepository
{
    Task<List<FlightSchedule>> GetSchedulesByDateRangeAsync(DateOnly startDate, DateOnly endDate);
    Task<FlightSchedule?> GetScheduleWithDetailsAsync(int scheduleId);
    Task<FlightSchedule?> GetScheduleByFlightNumberAndDateAsync(string flightNumber, DateOnly flightDate);
    Task<List<SeatInventory>> GetInventoriesByIdsAsync(IEnumerable<int> inventoryIds);
}
