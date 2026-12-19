// Staff endpoints for listing accounts, provisioning Admin/Clerk accounts, and updating role assignments.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers.Admin;

/// <summary>
/// Exposes user directory and Administrator-restricted role management routes under /api/admin/users.
/// </summary>
[ApiController]
[Route("api/admin/users")]
[Authorize(Roles = "Administrator,Clerk")]
public class AdminUsersController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminUsersController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet]
    public async Task<ActionResult<List<AdminUserDto>>> GetAll()
    {
        return Ok(await _adminService.GetUsersAsync());
    }

    [HttpPost("staff")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<AdminUserDto>> CreateStaff([FromBody] CreateStaffUserDto dto)
    {
        return Ok(await _adminService.CreateStaffUserAsync(dto));
    }

    [HttpPut("{userId}/roles")]
    [Authorize(Roles = "Administrator")]
    public async Task<ActionResult<AdminUserDto>> UpdateRoles(string userId, [FromBody] UpdateUserRolesDto dto)
    {
        return Ok(await _adminService.UpdateUserRolesAsync(userId, dto));
    }
}
