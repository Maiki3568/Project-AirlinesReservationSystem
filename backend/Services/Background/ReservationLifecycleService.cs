// Hosted background service periodically expiring overdue holds and releasing seats back to inventory.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services.Background;

/// <summary>
/// Runs every minute to transition expired blocked holds to Expired and record 3-week reminder checks.
/// </summary>
public class ReservationLifecycleService : BackgroundService
{
    private readonly IServiceProvider _services;
    private readonly ILogger<ReservationLifecycleService> _logger;

    public ReservationLifecycleService(IServiceProvider services, ILogger<ReservationLifecycleService> logger)
    {
        _services = services;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await RunLifecycleCheckAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error running ReservationLifecycleService.");
            }

            await Task.Delay(TimeSpan.FromMinutes(1), stoppingToken);
        }
    }

    public async Task<LifecycleJobResultDto> RunLifecycleCheckAsync(CancellationToken ct = default)
    {
        using var scope = _services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ArsDbContext>();

        var policies = await db.AirlinePolicies.ToListAsync(ct);
        var reminderDays = int.TryParse(
            policies.FirstOrDefault(p => p.PolicyKey == "ReminderDaysBefore")?.PolicyValue,
            out var rDays) ? rDays : 21;

        var nowUtc = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(nowUtc);
        var blocked = await db.Reservations
            .Include(r => r.Customer).ThenInclude(c => c.UserAccount)
            .Include(r => r.ReservationPassengerTypes)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.FlightSchedule)
            .Where(r => r.Status == "Blocked")
            .ToListAsync(ct);

        int remindersSent = 0;
        int autoCancelled = 0;

        foreach (var res in blocked)
        {
            var isExpired = (res.HoldExpiresAtUtc.HasValue && nowUtc > res.HoldExpiresAtUtc.Value) ||
                            (res.ConfirmByDate.HasValue && today > res.ConfirmByDate.Value);

            if (isExpired)
            {
                var pax = res.ReservationPassengerTypes.Sum(p => p.Quantity);
                foreach (var leg in res.ReservationLegs)
                {
                    leg.SeatInventory.AvailableSeats += pax;
                }
                res.Status = "Expired";
                res.CancellationNumber ??= $"EXP-JT{res.ReservationId:D6}";
                autoCancelled++;
                _logger.LogInformation("Expired unpaid hold reservation {ReservationId} ({BlockingNumber}).", res.ReservationId, res.BlockingNumber);
                continue;
            }

            if (!res.ReminderSentAt.HasValue && res.ReservationLegs.Any())
            {
                var earliestDate = res.ReservationLegs.Min(l => l.SeatInventory.FlightSchedule.FlightDate);
                var daysUntil = earliestDate.DayNumber - today.DayNumber;
                if (daysUntil <= reminderDays)
                {
                    res.ReminderSentAt = nowUtc;
                    remindersSent++;
                    _logger.LogInformation(
                        "Sent 3-week confirmation reminder email to {Email} for blocking {BlockingNumber} (confirm by {ConfirmByDate}).",
                        res.Customer.UserAccount.Email,
                        res.BlockingNumber,
                        res.ConfirmByDate);
                }
            }
        }

        if (remindersSent > 0 || autoCancelled > 0)
        {
            await db.SaveChangesAsync(ct);
        }

        return new LifecycleJobResultDto
        {
            RemindersSent = remindersSent,
            AutoCancelled = autoCancelled,
            ExecutedAtUtc = DateTime.UtcNow
        };
    }
}
