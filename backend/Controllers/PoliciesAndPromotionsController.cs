using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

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
