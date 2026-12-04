namespace Ars.Api.Models;

public class SmokingOption
{
    public int SmokingOptionId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    public ICollection<SeatInventory> SeatInventories { get; set; } = new List<SeatInventory>();
}
