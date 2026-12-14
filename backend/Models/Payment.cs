namespace Ars.Api.Models;

public class Payment
{
    public int PaymentId { get; set; }
    public int ReservationId { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public string Status { get; set; } = "Succeeded";
    public decimal Amount { get; set; }
    public string CardLast4 { get; set; } = string.Empty;
    public string? CardBrand { get; set; }
    public string? CardExpiry { get; set; }
    public string? IdempotencyKey { get; set; }
    public string? GatewayTransactionId { get; set; }
    public string? FailureReason { get; set; }
    public int? ParentPaymentId { get; set; }
    public string? ProcessedByUserId { get; set; }
    public DateTime PaymentDate { get; set; }

    public Reservation Reservation { get; set; } = null!;
    public Payment? ParentPayment { get; set; }
    public UserAccount? ProcessedByUser { get; set; }
}
