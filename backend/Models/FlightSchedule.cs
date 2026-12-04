namespace Ars.Api.Models;

public class FlightSchedule
{
    public int ScheduleId { get; set; }
    public int FlightId { get; set; }
    public DateOnly FlightDate { get; set; }
    public DateTime ScheduledDeparture { get; set; }
    public DateTime ScheduledArrival { get; set; }
    public DateTime? CurrentDeparture { get; set; }
    public DateTime? CurrentArrival { get; set; }
    public string Status { get; set; } = "Scheduled";

    public Flight Flight { get; set; } = null!;
    public ICollection<SeatInventory> SeatInventories { get; set; } = new List<SeatInventory>();
}
