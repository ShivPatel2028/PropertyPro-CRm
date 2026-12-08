using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Application.Common.Models;
using PropertyProCRM.Application.DTOs;
using PropertyProCRM.Domain.Entities;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class SuperAdminController : ControllerBase
{
    private readonly IAppDbContext _db;

    public SuperAdminController(IAppDbContext db) => _db = db;

    [HttpGet("analytics")]
    public async Task<ActionResult<ApiResponse<SuperAdminAnalyticsDto>>> GetAnalytics(CancellationToken ct)
    {
        var tenants = await _db.Tenants.ToListAsync(ct);
        var revenue = await _db.PaymentTransactions.Where(p => p.Status == PaymentStatus.Paid).SumAsync(p => p.AmountInr, ct);
        var users = await _db.Users.CountAsync(u => u.Role != UserRole.SuperAdmin, ct);
        var props = await _db.Properties.IgnoreQueryFilters().CountAsync(p => !p.IsDeleted, ct);
        var leads = await _db.Leads.IgnoreQueryFilters().CountAsync(l => !l.IsDeleted, ct);

        return Ok(ApiResponse<SuperAdminAnalyticsDto>.Ok(new SuperAdminAnalyticsDto(
            tenants.Count,
            tenants.Count(t => t.Status == TenantStatus.Active),
            tenants.Count(t => t.Status == TenantStatus.Trial),
            tenants.Count(t => t.Status == TenantStatus.Suspended),
            revenue,
            users,
            props,
            leads
        )));
    }

    [HttpGet("tenants")]
    public async Task<ActionResult<ApiResponse<List<TenantSummaryDto>>>> GetTenants(CancellationToken ct)
    {
        var list = await _db.Tenants
            .Include(t => t.SubscriptionPlan)
            .OrderByDescending(t => t.CreatedAt)
            .Select(t => new TenantSummaryDto(
                t.Id,
                t.CompanyName,
                t.Email,
                t.Phone,
                t.City,
                t.Status,
                t.SubscriptionPlan != null ? t.SubscriptionPlan.Name : "",
                t.SubscriptionEndsAt,
                t.Users.Count(u => !u.IsDeleted),
                _db.Properties.IgnoreQueryFilters().Count(p => p.TenantId == t.Id && !p.IsDeleted),
                _db.Leads.IgnoreQueryFilters().Count(l => l.TenantId == t.Id && !l.IsDeleted),
                t.CreatedAt
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<List<TenantSummaryDto>>.Ok(list));
    }

    [HttpPatch("tenants/{id:guid}/status")]
    public async Task<ActionResult<ApiResponse<string>>> ToggleTenantStatus(Guid id, [FromBody] TenantStatus status, CancellationToken ct)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == id, ct);
        if (tenant is null) return NotFound(ApiResponse<string>.Fail("Tenant not found."));

        tenant.Status = status;
        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok($"Tenant status updated to {status}."));
    }

    [HttpPost("plans")]
    public async Task<ActionResult<ApiResponse<SubscriptionPlanDto>>> CreatePlan(CreatePlanRequest req, CancellationToken ct)
    {
        var plan = new SubscriptionPlan
        {
            Name = req.Name.Trim(),
            Code = req.Code.Trim().ToUpperInvariant(),
            Description = req.Description.Trim(),
            MonthlyPriceInr = req.MonthlyPriceInr,
            YearlyPriceInr = req.YearlyPriceInr,
            MaxUsers = req.MaxUsers,
            MaxProperties = req.MaxProperties,
            MaxLeads = req.MaxLeads,
            HasWhatsAppIntegration = req.HasWhatsAppIntegration,
            HasAdvancedReports = req.HasAdvancedReports,
            IsActive = true
        };
        _db.SubscriptionPlans.Add(plan);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<SubscriptionPlanDto>.Ok(new SubscriptionPlanDto(
            plan.Id, plan.Name, plan.Code, plan.Description,
            plan.MonthlyPriceInr, plan.YearlyPriceInr,
            plan.MaxUsers, plan.MaxProperties, plan.MaxLeads,
            plan.HasWhatsAppIntegration, plan.HasAdvancedReports, plan.IsActive
        )));
    }
}
