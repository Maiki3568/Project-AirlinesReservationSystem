namespace Ars.Api.Models;

public class PricingRule
{
    public int RuleId { get; set; }
    public int MinDaysBefore { get; set; }
    public int MaxDaysBefore { get; set; }
    public decimal PriceMultiplier { get; set; }
}
