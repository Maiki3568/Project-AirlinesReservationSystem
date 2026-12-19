// Global ASP.NET Core exception middleware converting domain and database errors into JSON responses.
using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Middleware;

/// <summary>
/// Intercepts unhandled exceptions and maps payment, validation, auth, and concurrency failures to HTTP codes.
/// </summary>
public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            if (ex is PaymentFailedException pfe)
            {
                context.Response.StatusCode = (int)HttpStatusCode.PaymentRequired;
                context.Response.ContentType = "application/json";
                var payPayload = JsonSerializer.Serialize(new
                {
                    message = pfe.FailureReason,
                    failureReason = pfe.FailureReason,
                    reservationCode = pfe.ReservationCode,
                    status = pfe.ReservationStatus
                });
                await context.Response.WriteAsync(payPayload);
                return;
            }

            var statusCode = ex switch
            {
                ArgumentException or InvalidOperationException => (int)HttpStatusCode.BadRequest,
                KeyNotFoundException => (int)HttpStatusCode.NotFound,
                UnauthorizedAccessException => (int)HttpStatusCode.Forbidden,
                ConcurrencyConflictException or DbUpdateConcurrencyException => (int)HttpStatusCode.Conflict,
                _ => (int)HttpStatusCode.InternalServerError
            };

            if (statusCode == 500)
            {
                _logger.LogError(ex, "Unhandled exception occurred.");
            }

            context.Response.StatusCode = statusCode;
            context.Response.ContentType = "application/json";

            var message = statusCode == 500
                ? "An unexpected server error occurred."
                : ex is DbUpdateConcurrencyException
                    ? "Seats were booked by another passenger just now. Please re-select seats and try again."
                    : ex.Message;

            var payload = JsonSerializer.Serialize(new
            {
                message,
                detail = statusCode == 500 ? ex.Message : null
            });

            await context.Response.WriteAsync(payload);
        }
    }
}
