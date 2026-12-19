// Authenticated customer profile endpoints for reading and updating personal details.
using System.Security.Claims;
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

/// <summary>
/// Manages Customer-scoped profile routes under /api/profile.
/// </summary>
[ApiController]
[Route("api/profile")]
[Authorize(Roles = "Customer")]
public class ProfileController : ControllerBase
{
    private readonly IProfileService _profile;

    public ProfileController(IProfileService profile)
    {
        _profile = profile;
    }

    [HttpGet]
    public async Task<ActionResult<CustomerProfileDto>> Get()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _profile.GetProfileAsync(userId));
    }

    [HttpPut]
    public async Task<ActionResult<CustomerProfileDto>> Update([FromBody] UpdateProfileDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _profile.UpdateProfileAsync(userId, dto));
    }
}
