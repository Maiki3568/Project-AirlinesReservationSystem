namespace Ars.Api.Models;

public class UserAccount
{
    public string UserId { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string FirstName { get; set; } = string.Empty;
    public string LastName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;

    public Customer? Customer { get; set; }
    public Administrator? Administrator { get; set; }
    public Clerk? Clerk { get; set; }
}
