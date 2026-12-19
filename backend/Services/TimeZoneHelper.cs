// Utility converting UTC schedule timestamps into city-local timezones with safe UTC fallback.
namespace Ars.Api.Services;

/// <summary>
/// Provides timezone conversion helpers for flight departure and arrival display values.
/// </summary>
public static class TimeZoneHelper
{
    public static DateTime ConvertUtcToCityLocal(DateTime utcDateTime, string timeZoneId)
    {
        var utc = DateTime.SpecifyKind(utcDateTime, DateTimeKind.Utc);
        try
        {
            var tz = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
            return TimeZoneInfo.ConvertTimeFromUtc(utc, tz);
        }
        catch
        {
            return utc;
        }
    }
}
