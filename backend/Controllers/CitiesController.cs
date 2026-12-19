// Public city catalog and smart city disambiguation / nearest-hub lookup endpoints.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

/// <summary>
/// Exposes served city queries and fuzzy/regional resolution routes under /api/cities.
/// </summary>
[ApiController]
[Route("api/cities")]
public class CitiesController : ControllerBase
{
    private readonly ICityResolutionService _cityService;

    public CitiesController(ICityResolutionService cityService)
    {
        _cityService = cityService;
    }

    [HttpGet]
    public async Task<ActionResult<List<CityDto>>> GetAll()
    {
        return Ok(await _cityService.GetAllCitiesAsync());
    }

    [HttpGet("resolve")]
    public async Task<ActionResult<CityResolutionResultDto>> Resolve([FromQuery] string query)
    {
        return Ok(await _cityService.ResolveCityAsync(query));
    }
}
