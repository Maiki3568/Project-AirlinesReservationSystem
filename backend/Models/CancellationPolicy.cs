namespace Ars.Api.Models;

public class CancellationPolicy
{
    public int PolicyId { get; set; }
    public int MinDaysBefore { get; set; }
    public int MaxDaysBefore { get; set; }
    public decimal RefundPercent { get; set; }
    public string? Description { get; set; }
}
