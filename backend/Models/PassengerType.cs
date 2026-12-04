namespace Ars.Api.Models;

public class PassengerType
{
    public int PassengerTypeId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public decimal FareMultiplier { get; set; }

    public ICollection<ReservationPassengerType> ReservationPassengerTypes { get; set; } = new List<ReservationPassengerType>();
}
