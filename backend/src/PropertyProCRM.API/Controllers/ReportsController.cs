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
public class ReportsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IReportExportService _exportService;

    public ReportsController(IAppDbContext db, ITenantContext tenantContext, IReportExportService exportService)
    {
        _db = db;
        _tenantContext = tenantContext;
        _exportService = exportService;
    }

    [HttpGet("overview")]
    public async Task<ActionResult<ApiResponse<ReportsOverviewDto>>> GetOverview(CancellationToken ct)
    {
        var data = await BuildOverviewAsync(ct);
        return Ok(ApiResponse<ReportsOverviewDto>.Ok(data));
    }

    [HttpGet("export/pdf")]
    public async Task<IActionResult> ExportPdf(CancellationToken ct)
    {
        var tenant = await _db.Tenants.FirstOrDefaultAsync(t => t.Id == _tenantContext.TenantId, ct);
        var data = await BuildOverviewAsync(ct);
        var bytes = _exportService.ExportReportsToPdf(tenant?.CompanyName ?? "PropertyPro CRM", data);
        return File(bytes, "application/pdf", $"PropertyPro-Report-{DateTime.UtcNow:yyyyMMdd}.pdf");
    }

    [HttpGet("export/csv")]
    public async Task<IActionResult> ExportCsv(CancellationToken ct)
    {
        var data = await BuildOverviewAsync(ct);
        var bytes = _exportService.ExportReportsToCsv(data);
        return File(bytes, "text/csv", $"PropertyPro-Report-{DateTime.UtcNow:yyyyMMdd}.csv");
    }

    private async Task<ReportsOverviewDto> BuildOverviewAsync(CancellationToken ct)
    {
        var leads = await _db.Leads.ToListAsync(ct);
        var properties = await _db.Properties.ToListAsync(ct);
        var agents = await _db.Users.Where(u => u.TenantId == _tenantContext.TenantId).ToListAsync(ct);
        var visits = await _db.SiteVisits.ToListAsync(ct);

        var now = DateTime.UtcNow;
        var monthlyLeads = Enumerable.Range(0, 6)
            .Select(i => now.AddMonths(-5 + i))
            .Select(m => new MonthlyStatDto(
                m.ToString("MMM yyyy"),
                leads.Count(l => l.CreatedAt.Year == m.Year && l.CreatedAt.Month == m.Month),
                leads.Count(l => l.Status == LeadStatus.Converted && l.ConvertedAt.HasValue && l.ConvertedAt.Value.Year == m.Year && l.ConvertedAt.Value.Month == m.Month),
                leads.Where(l => l.Status == LeadStatus.Converted && l.ConvertedAt.HasValue && l.ConvertedAt.Value.Year == m.Year && l.ConvertedAt.Value.Month == m.Month).Sum(l => l.DealValue ?? 0)
            ))
            .ToList();

        var agentPerf = agents.Select(a =>
        {
            var aLeads = leads.Where(l => l.AssignedToUserId == a.Id).ToList();
            var converted = aLeads.Count(l => l.Status == LeadStatus.Converted);
            return new AgentPerformanceReportDto(
                a.Id,
                a.FullName,
                aLeads.Count,
                aLeads.Count(l => l.Temperature == LeadTemperature.Hot),
                converted,
                aLeads.Count > 0 ? Math.Round((decimal)converted / aLeads.Count * 100m, 1) : 0m,
                visits.Count(v => v.AssignedAgentId == a.Id && v.Status == SiteVisitStatus.Completed),
                aLeads.Where(l => l.Status == LeadStatus.Converted).Sum(l => l.DealValue ?? 0)
            );
        }).ToList();

        var propBreakdown = properties
            .GroupBy(p => p.PropertyType)
            .Select(g => new PropertyReportDto(
                g.Key.ToString(),
                g.Count(),
                g.Count(p => p.Status == PropertyStatus.Available),
                g.Count(p => p.Status == PropertyStatus.Sold || p.Status == PropertyStatus.Rented),
                g.Any() ? Math.Round(g.Average(p => p.Price), 0) : 0m
            ))
            .ToList();

        return new ReportsOverviewDto(monthlyLeads, agentPerf, propBreakdown);
    }
}
