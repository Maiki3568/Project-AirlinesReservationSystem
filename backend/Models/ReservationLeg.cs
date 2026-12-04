namespace Ars.Api.Models;

public class ReservationLeg
{
    public int LegId { get; set; }
    public int ReservationId { get; set; }
    public int InventoryId { get; set; }
    public byte LegOrder { get; set; }
    public string Direction { get; set; } = string.Empty;
    public decimal FareAmount { get; set; }

    public Reservation Reservation { get; set; } = null!;
    public SeatInventory SeatInventory { get; set; } = null!;
}
