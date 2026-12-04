namespace Ars.Api.Models;

public class Customer
{
    public string UserId { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Sex { get; set; } = string.Empty;
    public byte Age { get; set; }
    public string PreferredCardNumber { get; set; } = string.Empty;
    public int SkyMiles { get; set; }

    public UserAccount UserAccount { get; set; } = null!;
    public ICollection<Reservation> Reservations { get; set; } = new List<Reservation>();
}
