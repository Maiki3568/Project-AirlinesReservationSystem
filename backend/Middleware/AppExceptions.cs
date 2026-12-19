// Domain-specific exception types translated into explicit HTTP status responses by middleware.
namespace Ars.Api.Middleware;

/// <summary>
/// Raised when a payment gateway charge is declined, mapped to HTTP 402 Payment Required.
/// </summary>
public class PaymentFailedException : Exception
{
    public string FailureReason { get; }
    public string? ReservationCode { get; }
    public string? ReservationStatus { get; }

    public PaymentFailedException(string failureReason, string? reservationCode = null, string? reservationStatus = null)
        : base(failureReason)
    {
        FailureReason = failureReason;
        ReservationCode = reservationCode;
        ReservationStatus = reservationStatus;
    }
}

public class ConcurrencyConflictException : Exception
{
    public ConcurrencyConflictException(string message) : base(message)
    {
    }
}
