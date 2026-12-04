namespace Ars.Api.Models;

public class CabinClass
{
    public int CabinClassId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    public ICollection<SeatInventory> SeatInventories { get; set; } = new List<SeatInventory>();
}
