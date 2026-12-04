namespace Ars.Api.Models;

public class Promotion
{
    public int PromotionId { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal DiscountPercent { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }

    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}
