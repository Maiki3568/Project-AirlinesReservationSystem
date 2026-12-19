// Public reference-data endpoints supplying cabins, smoking options, policies, and active promotions.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

/// <summary>
/// Serves non-sensitive airline configuration and active promotional offers to client views.
/// </summary>
[ApiController]
[Route("api")]
public class PoliciesAndPromotionsController : ControllerBase
{
    private readonly IFlightService _flightService;

    public PoliciesAndPromotionsController(IFlightService flightService)
    {
        _flightService = flightService;
    }

    [HttpGet("policies/reference")]
    public async Task<ActionResult<ReferenceDataDto>> GetReferenceData()
    {
        return Ok(await _flightService.GetReferenceDataAsync());
    }

    [HttpGet("promotions/active")]
    public async Task<ActionResult<List<PromotionDto>>> GetActivePromotions()
    {
        return Ok(await _flightService.GetActivePromotionsAsync());
    }
}
