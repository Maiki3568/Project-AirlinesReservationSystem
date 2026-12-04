namespace Ars.Api.Services;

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
