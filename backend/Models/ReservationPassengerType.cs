namespace Ars.Api.Models;

public class ReservationPassengerType
{
    public int ReservationId { get; set; }
    public int PassengerTypeId { get; set; }
    public int Quantity { get; set; }

    public Reservation Reservation { get; set; } = null!;
    public PassengerType PassengerType { get; set; } = null!;
}
