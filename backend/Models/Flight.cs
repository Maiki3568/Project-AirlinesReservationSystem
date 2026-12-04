namespace Ars.Api.Models;

public class Flight
{
    public int FlightId { get; set; }
    public int RouteId { get; set; }
    public string FlightNumber { get; set; } = string.Empty;
    public bool IsOperational { get; set; } = true;

    public Route Route { get; set; } = null!;
    public ICollection<FlightSchedule> FlightSchedules { get; set; } = new List<FlightSchedule>();
}
