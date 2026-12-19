// Staff endpoints for city, route, flight, schedule, seat inventory, and passenger manifest management.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers.Admin;

/// <summary>
/// Restricts read/manifest actions to Administrator/Clerk and mutations to Administrator.
/// </summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Administrator,Clerk")]
public class AdminFlightsController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminFlightsController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("cities")]
    public async Task<ActionResult<List<CityDto>>> GetCities() => Ok(await _adminService.GetCitiesAsync());

    [HttpPost("cities")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<CityDto>> CreateCity([FromBody] CityDto dto) => Ok(await _adminService.CreateCityAsync(dto));

    [HttpPut("cities/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<CityDto>> UpdateCity(int id, [FromBody] CityDto dto) => Ok(await _adminService.UpdateCityAsync(id, dto));

    [HttpDelete("cities/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> DeleteCity(int id)
    {
        await _adminService.DeleteCityAsync(id);
        return NoContent();
    }

    [HttpGet("routes")]
    public async Task<ActionResult<List<RouteAdminDto>>> GetRoutes() => Ok(await _adminService.GetRoutesAsync());

    [HttpPost("routes")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<RouteAdminDto>> CreateRoute([FromBody] CreateUpdateRouteDto dto) => Ok(await _adminService.CreateRouteAsync(dto));

    [HttpPut("routes/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<RouteAdminDto>> UpdateRoute(int id, [FromBody] CreateUpdateRouteDto dto) => Ok(await _adminService.UpdateRouteAsync(id, dto));

    [HttpDelete("routes/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> DeleteRoute(int id)
    {
        await _adminService.DeleteRouteAsync(id);
        return NoContent();
    }

    [HttpGet("flights")]
    public async Task<ActionResult<List<FlightAdminDto>>> GetFlights() => Ok(await _adminService.GetFlightsAsync());

    [HttpPost("flights")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<FlightAdminDto>> CreateFlight([FromBody] CreateUpdateFlightDto dto) => Ok(await _adminService.CreateFlightAsync(dto));

    [HttpPut("flights/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<FlightAdminDto>> UpdateFlight(int id, [FromBody] CreateUpdateFlightDto dto) => Ok(await _adminService.UpdateFlightAsync(id, dto));

    [HttpDelete("flights/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> DeleteFlight(int id)
    {
        await _adminService.DeleteFlightAsync(id);
        return NoContent();
    }

    [HttpGet("schedules")]
    public async Task<ActionResult<List<ScheduleAdminDto>>> GetSchedules(
        [FromQuery] string? flightNumber = null,
        [FromQuery] string? status = null,
        [FromQuery] DateOnly? fromDate = null,
        [FromQuery] DateOnly? toDate = null)
    {
        return Ok(await _adminService.GetSchedulesAsync(flightNumber, status, fromDate, toDate));
    }

    [HttpPost("schedules")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<ScheduleAdminDto>> CreateSchedule([FromBody] CreateScheduleDto dto) => Ok(await _adminService.CreateScheduleAsync(dto));

    [HttpPut("schedules/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<ScheduleAdminDto>> UpdateSchedule(int id, [FromBody] UpdateScheduleDto dto) => Ok(await _adminService.UpdateScheduleAsync(id, dto));

    [HttpDelete("schedules/{id:int}")]
    [Authorize(Roles = "Administrator")]
    public async Task<IActionResult> DeleteSchedule(int id)
    {
        await _adminService.DeleteScheduleAsync(id);
        return NoContent();
    }

    [HttpGet("schedules/{scheduleId:int}/inventory")]
    public async Task<ActionResult<List<SeatTierDto>>> GetInventory(int scheduleId) => Ok(await _adminService.GetScheduleInventoriesAsync(scheduleId));

    [HttpPut("schedules/{scheduleId:int}/inventory")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<SeatTierDto>> UpsertInventory(int scheduleId, [FromBody] UpsertSeatInventoryDto dto) =>
        Ok(await _adminService.UpsertScheduleInventoryAsync(scheduleId, dto));

    [HttpGet("schedules/{scheduleId:int}/passengers")]
    public async Task<ActionResult<SchedulePassengersResponseDto>> GetSchedulePassengers(int scheduleId) =>
        Ok(await _adminService.GetSchedulePassengersAsync(scheduleId));
}
