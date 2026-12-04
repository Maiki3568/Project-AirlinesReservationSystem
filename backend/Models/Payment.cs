namespace Ars.Api.Models;

public class Payment
{
    public int PaymentId { get; set; }
    public int ReservationId { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string CardLast4 { get; set; } = string.Empty;
    public DateTime PaymentDate { get; set; }

    public Reservation Reservation { get; set; } = null!;
}
