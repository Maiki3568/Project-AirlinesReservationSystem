namespace Ars.Api.Models;

public class Route
{
    public int RouteId { get; set; }
    public int OriginCityId { get; set; }
    public int DestinationCityId { get; set; }
    public decimal DistanceMiles { get; set; }

    public City OriginCity { get; set; } = null!;
    public City DestinationCity { get; set; } = null!;
    public ICollection<Flight> Flights { get; set; } = new List<Flight>();
}
