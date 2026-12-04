namespace Ars.Api.Models;

public class Clerk
{
    public string UserId { get; set; } = string.Empty;
    public UserAccount UserAccount { get; set; } = null!;
}
