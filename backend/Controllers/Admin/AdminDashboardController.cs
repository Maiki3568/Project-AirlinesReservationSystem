// Staff analytics dashboard and Administrator-only lifecycle job trigger endpoints.
using Ars.Api.DTOs;
using Ars.Api.Services.Background;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers.Admin;

/// <summary>
/// Exposes operational KPI metrics and manual hold-expiry job execution under /api/admin.
/// </summary>
[ApiController]
[Route("api/admin")]
public class AdminDashboardController : ControllerBase
{
    private readonly IAdminService _adminService;
    private readonly ReservationLifecycleService _lifecycleService;

    public AdminDashboardController(IAdminService adminService, ReservationLifecycleService lifecycleService)
    {
        _adminService = adminService;
        _lifecycleService = lifecycleService;
    }

    [HttpGet("dashboard")]
    [Authorize(Roles = "Administrator,Clerk")]
    public async Task<ActionResult<AdminDashboardDto>> GetDashboard()
    {
        return Ok(await _adminService.GetDashboardAsync());
    }

    [HttpPost("jobs/run-lifecycle")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<LifecycleJobResultDto>> RunLifecycleJob(CancellationToken ct)
    {
        return Ok(await _lifecycleService.RunLifecycleCheckAsync(ct));
    }
}
