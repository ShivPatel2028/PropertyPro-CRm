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

    [HttpGet("tenants/{id:guid}")]
    public async Task<ActionResult<ApiResponse<TenantDetailDto>>> GetTenant(Guid id, CancellationToken ct)
    {
        var tenant = await _db.Tenants
            .Include(t => t.SubscriptionPlan)
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        if (tenant is null)
            return NotFound(ApiResponse<TenantDetailDto>.Fail("Company not found."));

        var team = await _db.Users
            .Where(u => u.TenantId == id && !u.IsDeleted)
            .Select(u => new TeamMemberDto(
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                u.Role,
                u.IsActive,
                u.LastLoginAt,
                _db.Leads.IgnoreQueryFilters().Count(l => !l.IsDeleted && l.AssignedToUserId == u.Id),
                _db.Leads.IgnoreQueryFilters().Count(l => !l.IsDeleted && l.AssignedToUserId == u.Id && l.Status == LeadStatus.Converted),
                _db.SiteVisits.IgnoreQueryFilters().Count(v => !v.IsDeleted && v.AssignedAgentId == u.Id && v.Status == SiteVisitStatus.Scheduled)
            ))
            .ToListAsync(ct);

        var properties = await _db.Properties.IgnoreQueryFilters()
            .Where(p => p.TenantId == id && !p.IsDeleted)
            .Include(p => p.Images)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new PropertyDto(
                p.Id, p.Title, p.Description, p.PropertyType, p.ListingType, p.Status,
                p.Price, p.AreaSqFt, p.Bedrooms, p.Bathrooms, p.Facing, p.ReraId,
                p.City, p.Locality, p.FullAddress, p.PinCode, p.CreatedAt,
                p.Images.OrderBy(i => i.SortOrder).Select(i => new PropertyImageDto(i.Id, i.ImageUrl, i.FileName, i.IsPrimary, i.SortOrder)).ToList()
            ))
            .ToListAsync(ct);

        var leads = await _db.Leads.IgnoreQueryFilters()
            .Where(l => l.TenantId == id && !l.IsDeleted)
            .Include(l => l.InterestedProperty)
            .Include(l => l.AssignedToUser)
            .OrderByDescending(l => l.CreatedAt)
            .Select(l => new LeadDto(
                l.Id, l.CustomerName, l.Phone, l.Email, l.BudgetMin, l.BudgetMax, l.PreferredLocation,
                l.InterestedPropertyId, l.InterestedProperty != null ? l.InterestedProperty.Title : null,
                l.Source, l.Temperature, l.Status,
                l.AssignedToUserId, l.AssignedToUser != null ? l.AssignedToUser.FullName : null,
                l.DealValue, l.ConvertedAt, l.CreatedAt
            ))
            .ToListAsync(ct);

        var followUps = await _db.FollowUps.IgnoreQueryFilters()
            .Where(f => f.TenantId == id && !f.IsDeleted)
            .Include(f => f.Lead)
            .Include(f => f.AssignedToUser)
            .OrderByDescending(f => f.ScheduledAt)
            .Select(f => new FollowUpDto(
                f.Id, f.LeadId,
                f.Lead != null ? f.Lead.CustomerName : "",
                f.Lead != null ? f.Lead.Phone : "",
                f.AssignedToUserId,
                f.AssignedToUser != null ? f.AssignedToUser.FullName : "",
                f.Type, f.Status, f.ScheduledAt, f.CompletedAt, f.Notes, f.Outcome
            ))
            .ToListAsync(ct);

        var siteVisits = await _db.SiteVisits.IgnoreQueryFilters()
            .Where(v => v.TenantId == id && !v.IsDeleted)
            .Include(v => v.Lead)
            .Include(v => v.Property)
            .Include(v => v.AssignedAgent)
            .OrderByDescending(v => v.ScheduledAt)
            .Select(v => new SiteVisitDto(
                v.Id, v.LeadId,
                v.Lead != null ? v.Lead.CustomerName : "",
                v.Lead != null ? v.Lead.Phone : "",
                v.PropertyId,
                v.Property != null ? v.Property.Title : "",
                v.Property != null ? v.Property.Locality : "",
                v.AssignedAgentId,
                v.AssignedAgent != null ? v.AssignedAgent.FullName : "",
                v.ScheduledAt, v.Status, v.CustomerFeedback, v.AgentNotes, v.Rating
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<TenantDetailDto>.Ok(new TenantDetailDto(
            tenant.Id,
            tenant.CompanyName,
            tenant.Email,
            tenant.Phone,
            tenant.City,
            tenant.State,
            tenant.ReraNumber,
            tenant.GstNumber,
            tenant.Status,
            tenant.SubscriptionPlan != null ? tenant.SubscriptionPlan.Name : "",
            tenant.SubscriptionStartsAt,
            tenant.SubscriptionEndsAt,
            tenant.CreatedAt,
            team,
            properties,
            leads,
            followUps,
            siteVisits
        )));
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
