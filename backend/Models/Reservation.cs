namespace Ars.Api.Models;

public class Reservation
{
    public int ReservationId { get; set; }
    public string UserId { get; set; } = string.Empty;
    public int? PromotionId { get; set; }
    public string? BlockingNumber { get; set; }
    public string? ConfirmationNumber { get; set; }
    public string? CancellationNumber { get; set; }
    public string? TicketNumber { get; set; }
    public string Status { get; set; } = string.Empty;
    public string TripType { get; set; } = string.Empty;
    public DateTime BookingDate { get; set; }
    public DateOnly? ConfirmByDate { get; set; }
    public DateTime? HoldExpiresAtUtc { get; set; }
    public DateTime? ReminderSentAt { get; set; }
    public decimal TotalAmount { get; set; }
    public decimal? RefundAmount { get; set; }
    public string? ProcessedByUserId { get; set; }

    public Customer Customer { get; set; } = null!;
    public Promotion? Promotion { get; set; }
    public UserAccount? ProcessedByUser { get; set; }
    public ICollection<ReservationPassengerType> ReservationPassengerTypes { get; set; } = new List<ReservationPassengerType>();
    public ICollection<ReservationLeg> ReservationLegs { get; set; } = new List<ReservationLeg>();
    public ICollection<Payment> Payments { get; set; } = new List<Payment>();
}
