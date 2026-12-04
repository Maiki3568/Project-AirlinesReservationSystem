namespace Ars.Api.Models;

public class AirlinePolicy
{
    public string PolicyKey { get; set; } = string.Empty;
    public string PolicyValue { get; set; } = string.Empty;
    public string? Description { get; set; }
}
