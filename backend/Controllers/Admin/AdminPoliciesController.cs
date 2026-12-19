// Administrator-only endpoints configuring pricing multipliers, refund schedules, airline rules, and promotions.
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Ars.Api.Controllers.Admin;

/// <summary>
/// Exposes CRUD routes for business policy parameters under /api/admin.
/// </summary>
[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Administrator")]
public class AdminPoliciesController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminPoliciesController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("pricing-rules")]
    public async Task<ActionResult<List<PricingRuleDto>>> GetPricingRules() => Ok(await _adminService.GetPricingRulesAsync());

    [HttpPost("pricing-rules")]
    public async Task<ActionResult<PricingRuleDto>> CreatePricingRule([FromBody] PricingRuleDto dto) => Ok(await _adminService.UpsertPricingRuleAsync(null, dto));

    [HttpPut("pricing-rules/{id:int}")]
    public async Task<ActionResult<PricingRuleDto>> UpdatePricingRule(int id, [FromBody] PricingRuleDto dto) => Ok(await _adminService.UpsertPricingRuleAsync(id, dto));

    [HttpDelete("pricing-rules/{id:int}")]
    public async Task<IActionResult> DeletePricingRule(int id)
    {
        await _adminService.DeletePricingRuleAsync(id);
        return NoContent();
    }

    [HttpGet("cancellation-policies")]
    public async Task<ActionResult<List<CancellationPolicyDto>>> GetCancellationPolicies() => Ok(await _adminService.GetCancellationPoliciesAsync());

    [HttpPost("cancellation-policies")]
    public async Task<ActionResult<CancellationPolicyDto>> CreateCancellationPolicy([FromBody] CancellationPolicyDto dto) => Ok(await _adminService.UpsertCancellationPolicyAsync(null, dto));

    [HttpPut("cancellation-policies/{id:int}")]
    public async Task<ActionResult<CancellationPolicyDto>> UpdateCancellationPolicy(int id, [FromBody] CancellationPolicyDto dto) => Ok(await _adminService.UpsertCancellationPolicyAsync(id, dto));

    [HttpDelete("cancellation-policies/{id:int}")]
    public async Task<IActionResult> DeleteCancellationPolicy(int id)
    {
        await _adminService.DeleteCancellationPolicyAsync(id);
        return NoContent();
    }

    [HttpGet("airline-policies")]
    public async Task<ActionResult<List<AirlinePolicyDto>>> GetAirlinePolicies() => Ok(await _adminService.GetAirlinePoliciesAsync());

    [HttpPut("airline-policies")]
    public async Task<ActionResult<AirlinePolicyDto>> UpsertAirlinePolicy([FromBody] AirlinePolicyDto dto) => Ok(await _adminService.UpsertAirlinePolicyAsync(dto));

    [HttpGet("promotions")]
    public async Task<ActionResult<List<PromotionDto>>> GetPromotions() => Ok(await _adminService.GetPromotionsAsync());

    [HttpPost("promotions")]
    public async Task<ActionResult<PromotionDto>> CreatePromotion([FromBody] PromotionDto dto) => Ok(await _adminService.UpsertPromotionAsync(null, dto));

    [HttpPut("promotions/{id:int}")]
    public async Task<ActionResult<PromotionDto>> UpdatePromotion(int id, [FromBody] PromotionDto dto) => Ok(await _adminService.UpsertPromotionAsync(id, dto));

    [HttpDelete("promotions/{id:int}")]
    public async Task<IActionResult> DeletePromotion(int id)
    {
        await _adminService.DeletePromotionAsync(id);
        return NoContent();
    }
}
