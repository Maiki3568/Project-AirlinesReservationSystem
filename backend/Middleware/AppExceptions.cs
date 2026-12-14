namespace Ars.Api.Middleware;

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
