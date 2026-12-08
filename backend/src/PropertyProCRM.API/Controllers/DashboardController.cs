using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Application.Common.Models;
using PropertyProCRM.Application.DTOs;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "CompanyAdmin,Agent")]
public class DashboardController : ControllerBase
{
    private readonly IAppDbContext _db;

    public DashboardController(IAppDbContext db) => _db = db;

    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<DashboardSummaryDto>>> GetSummary(CancellationToken ct)
    {
        var totalProps = await _db.Properties.CountAsync(ct);
        var availableProps = await _db.Properties.CountAsync(p => p.Status == PropertyStatus.Available, ct);

        var leads = await _db.Leads.ToListAsync(ct);
        var activeLeads = leads.Count(l => l.Status != LeadStatus.Converted && l.Status != LeadStatus.Lost);
        var convertedLeads = leads.Count(l => l.Status == LeadStatus.Converted);
        var totalPipelineValue = leads.Where(l => l.Status != LeadStatus.Lost).Sum(l => l.DealValue ?? l.BudgetMax ?? 0);
        var convertedRevenue = leads.Where(l => l.Status == LeadStatus.Converted).Sum(l => l.DealValue ?? 0);

        var pendingFollowUps = await _db.FollowUps.CountAsync(f => f.Status == FollowUpStatus.Pending, ct);
        var scheduledVisits = await _db.SiteVisits.CountAsync(v => v.Status == SiteVisitStatus.Scheduled, ct);

        var now = DateTime.UtcNow;
        var monthlyStats = Enumerable.Range(0, 6)
            .Select(i => now.AddMonths(-5 + i))
            .Select(m => new MonthlyStatDto(
                m.ToString("MMM yyyy"),
                leads.Count(l => l.CreatedAt.Year == m.Year && l.CreatedAt.Month == m.Month),
                leads.Count(l => l.Status == LeadStatus.Converted && l.ConvertedAt.HasValue && l.ConvertedAt.Value.Year == m.Year && l.ConvertedAt.Value.Month == m.Month),
                leads.Where(l => l.Status == LeadStatus.Converted && l.ConvertedAt.HasValue && l.ConvertedAt.Value.Year == m.Year && l.ConvertedAt.Value.Month == m.Month).Sum(l => l.DealValue ?? 0)
            ))
            .ToList();

        var pipeline = Enum.GetValues<LeadStatus>()
            .Select(s => new LeadStatusCountDto(s.ToString(), leads.Count(l => l.Status == s)))
            .ToList();

        var activities = await _db.ActivityLogs
            .OrderByDescending(a => a.CreatedAt)
            .Take(10)
            .Select(a => new ActivityLogDto(a.Id, a.UserName, a.Action, a.EntityType, a.Description, a.CreatedAt))
            .ToListAsync(ct);

        return Ok(ApiResponse<DashboardSummaryDto>.Ok(new DashboardSummaryDto(
            totalProps,
            availableProps,
            activeLeads,
            convertedLeads,
            pendingFollowUps,
            scheduledVisits,
            totalPipelineValue,
            convertedRevenue,
            monthlyStats,
            pipeline,
            activities
        )));
    }
}
