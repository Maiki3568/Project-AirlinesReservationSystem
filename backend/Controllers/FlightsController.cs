// Public flight availability search, fare quoting, and schedule status lookup endpoints.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

/// <summary>
/// Exposes flight search, pricing quote, and lookup routes under /api/flights.
/// </summary>
[ApiController]
[Route("api/flights")]
public class FlightsController : ControllerBase
{
    private readonly IFlightService _flightService;
    private readonly IPricingService _pricingService;

    public FlightsController(IFlightService flightService, IPricingService pricingService)
    {
        _flightService = flightService;
        _pricingService = pricingService;
    }

    [HttpPost("search")]
    public async Task<ActionResult<FlightSearchResponseDto>> Search([FromBody] FlightSearchRequestDto dto)
    {
        return Ok(await _flightService.SearchAvailabilityAsync(dto));
    }

    [HttpPost("quote")]
    public async Task<ActionResult<FlightQuoteResponseDto>> Quote([FromBody] FlightQuoteRequestDto dto)
    {
        return Ok(await _pricingService.CalculateQuoteAsync(dto));
    }

    [HttpGet("lookup")]
    public async Task<ActionResult<FlightLookupDto>> Lookup([FromQuery] string flightNumber, [FromQuery] DateOnly flightDate)
    {
        return Ok(await _flightService.LookupFlightAsync(flightNumber, flightDate));
    }

    [HttpGet("schedules/{scheduleId:int}")]
    public async Task<ActionResult<FlightLookupDto>> GetScheduleDetail(int scheduleId)
    {
        return Ok(await _flightService.GetScheduleDetailAsync(scheduleId));
    }
}
