using System.ComponentModel.DataAnnotations;

namespace Ars.Api.DTOs;

public class PaymentCardInputDto
{
    [Required, MaxLength(100)]
    public string CardholderName { get; set; } = string.Empty;

    [Required, MaxLength(25)]
    public string CardNumber { get; set; } = string.Empty;

    [Required, MaxLength(7)]
    public string CardExpiry { get; set; } = string.Empty;

    [Required, MaxLength(4)]
    public string Cvv { get; set; } = string.Empty;
}

public class CreateReservationRequestDto
{
    [Required]
    public string TripType { get; set; } = "OneWay";

    [Required]
    public List<int> OnwardInventoryIds { get; set; } = new();

    public List<int> ReturnInventoryIds { get; set; } = new();

    [Required]
    public List<PassengerCountDto> Passengers { get; set; } = new();

    public int? PromotionId { get; set; }
    public bool ForCheckout { get; set; }
    public string? IdempotencyKey { get; set; }
    public PaymentCardInputDto? Payment { get; set; }
    public string? CardNumber { get; set; }
}

public class PayReservationRequestDto
{
    [Required]
    public string ReservationCode { get; set; } = string.Empty;

    [Required, MaxLength(64)]
    public string IdempotencyKey { get; set; } = string.Empty;

    [Required]
    public PaymentCardInputDto Payment { get; set; } = null!;
}

public class ConfirmReservationRequestDto
{
    [Required]
    public string BlockingNumber { get; set; } = string.Empty;

    public string? IdempotencyKey { get; set; }
    public PaymentCardInputDto? Payment { get; set; }
    public string? CardNumber { get; set; }
}

public class RescheduleReservationRequestDto
{
    [Required]
    public string ConfirmationNumber { get; set; } = string.Empty;

    [Required]
    public List<int> NewOnwardInventoryIds { get; set; } = new();

    public List<int> NewReturnInventoryIds { get; set; } = new();

    public string? IdempotencyKey { get; set; }
    public PaymentCardInputDto? Payment { get; set; }
    public string? CardNumber { get; set; }
}

public class CancelReservationRequestDto
{
    [Required]
    public string ReservationCode { get; set; } = string.Empty;
    public string? CardNumber { get; set; }
}

public class ReservationLegDetailDto
{
    public int LegId { get; set; }
    public int InventoryId { get; set; }
    public int ScheduleId { get; set; }
    public byte LegOrder { get; set; }
    public string Direction { get; set; } = string.Empty;
    public string FlightNumber { get; set; } = string.Empty;
    public DateOnly FlightDate { get; set; }
    public string OriginCity { get; set; } = string.Empty;
    public string DestinationCity { get; set; } = string.Empty;
    public DateTime ScheduledDepartureUtc { get; set; }
    public DateTime ScheduledArrivalUtc { get; set; }
    public DateTime OriginLocalDeparture { get; set; }
    public DateTime DestinationLocalArrival { get; set; }
    public DateTime? CurrentDepartureUtc { get; set; }
    public DateTime? CurrentArrivalUtc { get; set; }
    public DateTime? OriginLocalCurrentDeparture { get; set; }
    public DateTime? DestinationLocalCurrentArrival { get; set; }
    public bool HasLastMinuteChange { get; set; }
    public string FlightStatus { get; set; } = string.Empty;
    public string CabinClassCode { get; set; } = string.Empty;
    public string CabinClassName { get; set; } = string.Empty;
    public string SmokingOptionCode { get; set; } = string.Empty;
    public string SmokingOptionName { get; set; } = string.Empty;
    public decimal DistanceMiles { get; set; }
    public decimal FareAmount { get; set; }
}

public class ReservationPassengerBreakdownDto
{
    public int PassengerTypeId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Quantity { get; set; }
}

public class PaymentDto
{
    public int PaymentId { get; set; }
    public string PaymentType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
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
}

public class ReservationDetailDto
{
    public int ReservationId { get; set; }
    public string UserId { get; set; } = string.Empty;
    public string CustomerName { get; set; } = string.Empty;
    public string CustomerEmail { get; set; } = string.Empty;
    public int? PromotionId { get; set; }
    public string? PromotionDescription { get; set; }
    public decimal? PromotionDiscountPercent { get; set; }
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
    public bool HasAnyLastMinuteChange { get; set; }
    public decimal? PriceDifferencePaidOrRefunded { get; set; }
    public int? SkyMilesChanged { get; set; }
    public List<ReservationPassengerBreakdownDto> Passengers { get; set; } = new();
    public List<ReservationLegDetailDto> Legs { get; set; } = new();
    public List<PaymentDto> Payments { get; set; } = new();
}

public class CancelPreviewDto
{
    public ReservationDetailDto Reservation { get; set; } = null!;
    public int DaysBeforeDeparture { get; set; }
    public decimal RefundPercent { get; set; }
    public decimal RefundAmount { get; set; }
    public int SkyMilesToDeduct { get; set; }
    public List<CancellationPolicyDto> CancellationPolicies { get; set; } = new();
}
