// Staff booking desk endpoints enabling Administrators and Clerks to view, create, collect payment, or cancel tickets.
using System.Security.Claims;
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers.Admin;

/// <summary>
/// Exposes assisted booking operations under /api/admin/reservations with staff audit attribution.
/// </summary>
[ApiController]
[Route("api/admin/reservations")]
[Authorize(Roles = "Administrator,Clerk")]
public class AdminReservationsController : ControllerBase
{
    private readonly IAdminService _adminService;
    private readonly IReservationService _resService;

    public AdminReservationsController(IAdminService adminService, IReservationService resService)
    {
        _adminService = adminService;
        _resService = resService;
    }

    [HttpGet]
    public async Task<ActionResult<List<ReservationDetailDto>>> GetAll([FromQuery] string? search = null, [FromQuery] string? status = null)
    {
        return Ok(await _adminService.GetAllReservationsAsync(search, status));
    }

    [HttpPost]
    public async Task<ActionResult<ReservationDetailDto>> BookForCustomer([FromBody] AdminBookForUserDto dto)
    {
        var staffUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _adminService.BookForCustomerAsync(dto, staffUserId));
    }

    [HttpPost("pay")]
    public async Task<ActionResult<ReservationDetailDto>> Pay([FromBody] PayReservationRequestDto dto)
    {
        var staffUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _resService.PayReservationAsync(string.Empty, dto, isStaff: true, processedByUserId: staffUserId));
    }

    [HttpPost("confirm")]
    public async Task<ActionResult<ReservationDetailDto>> Confirm([FromBody] ConfirmReservationRequestDto dto)
    {
        var staffUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _resService.ConfirmBlockedReservationAsync(string.Empty, dto, isStaff: true, processedByUserId: staffUserId));
    }

    [HttpPost("cancel")]
    public async Task<ActionResult<ReservationDetailDto>> Cancel([FromBody] CancelReservationRequestDto dto)
    {
        var staffUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _resService.CancelReservationAsync(string.Empty, dto, isStaff: true, processedByUserId: staffUserId));
    }

    [HttpPost("reschedule")]
    public async Task<ActionResult<ReservationDetailDto>> Reschedule([FromBody] RescheduleReservationRequestDto dto)
    {
        var staffUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _resService.RescheduleReservationAsync(string.Empty, dto, isStaff: true, processedByUserId: staffUserId));
    }
}
