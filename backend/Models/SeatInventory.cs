namespace Ars.Api.Models;

public class SeatInventory
{
    public int InventoryId { get; set; }
    public int ScheduleId { get; set; }
    public int CabinClassId { get; set; }
    public int SmokingOptionId { get; set; }
    public int TotalSeats { get; set; }
    public int AvailableSeats { get; set; }
    public decimal BaseFare { get; set; }
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    public FlightSchedule FlightSchedule { get; set; } = null!;
    public CabinClass CabinClass { get; set; } = null!;
    public SmokingOption SmokingOption { get; set; } = null!;
    public ICollection<ReservationLeg> ReservationLegs { get; set; } = new List<ReservationLeg>();
}
