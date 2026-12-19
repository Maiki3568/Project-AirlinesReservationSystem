// Customer-scoped reservation lifecycle endpoints (hold, pay, reschedule, cancel, status lookup).
using System.Security.Claims;
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers;

/// <summary>
/// Exposes authenticated customer booking and payment settlement routes under /api/reservations.
/// </summary>
[ApiController]
[Route("api/reservations")]
[Authorize(Roles = "Customer")]
public class ReservationsController : ControllerBase
{
    private readonly IReservationService _resService;

    public ReservationsController(IReservationService resService)
    {
        _resService = resService;
    }

    [HttpGet("my")]
    public async Task<ActionResult<List<ReservationDetailDto>>> GetMyReservations([FromQuery] string? status = null)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.GetMyReservationsAsync(userId, status));
    }

    [HttpGet("status")]
    public async Task<ActionResult<ReservationDetailDto>> GetStatus([FromQuery] string code)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.GetReservationStatusAsync(userId, code));
    }

    [HttpPost("block")]
    public async Task<ActionResult<ReservationDetailDto>> Block([FromBody] CreateReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.BlockReservationAsync(userId, dto));
    }

    [HttpPost("buy")]
    public async Task<ActionResult<ReservationDetailDto>> Buy([FromBody] CreateReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.BuyReservationAsync(userId, dto));
    }

    [HttpPost("pay")]
    public async Task<ActionResult<ReservationDetailDto>> Pay([FromBody] PayReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.PayReservationAsync(userId, dto));
    }

    [HttpPost("confirm")]
    public async Task<ActionResult<ReservationDetailDto>> Confirm([FromBody] ConfirmReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.ConfirmBlockedReservationAsync(userId, dto));
    }

    [HttpPost("reschedule")]
    public async Task<ActionResult<ReservationDetailDto>> Reschedule([FromBody] RescheduleReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.RescheduleReservationAsync(userId, dto));
    }

    [HttpGet("cancel-preview")]
    public async Task<ActionResult<CancelPreviewDto>> CancelPreview([FromQuery] string code)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.GetCancelPreviewAsync(userId, code));
    }

    [HttpPost("cancel")]
    public async Task<ActionResult<ReservationDetailDto>> Cancel([FromBody] CancelReservationRequestDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
        return Ok(await _resService.CancelReservationAsync(userId, dto));
    }
}
