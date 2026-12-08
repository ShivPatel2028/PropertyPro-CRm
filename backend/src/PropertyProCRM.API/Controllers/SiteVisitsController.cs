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
[Authorize(Roles = "CompanyAdmin,Agent")]
public class SiteVisitsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public SiteVisitsController(IAppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<SiteVisitDto>>>> GetAll([FromQuery] SiteVisitStatus? status, CancellationToken ct)
    {
        var query = _db.SiteVisits
            .Include(v => v.Lead)
            .Include(v => v.Property)
            .Include(v => v.AssignedAgent)
            .AsQueryable();

        if (status.HasValue) query = query.Where(v => v.Status == status.Value);

        var items = await query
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

        return Ok(ApiResponse<List<SiteVisitDto>>.Ok(items));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<SiteVisitDto>>> Create(CreateSiteVisitRequest req, CancellationToken ct)
    {
        var visit = new SiteVisit
        {
            LeadId = req.LeadId,
            PropertyId = req.PropertyId,
            AssignedAgentId = req.AssignedAgentId ?? _tenantContext.UserId ?? Guid.Empty,
            ScheduledAt = req.ScheduledAt,
            Status = SiteVisitStatus.Scheduled,
            AgentNotes = req.AgentNotes
        };
        _db.SiteVisits.Add(visit);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<SiteVisitDto>.Ok(new SiteVisitDto(
            visit.Id, visit.LeadId, "", "", visit.PropertyId, "", "",
            visit.AssignedAgentId, _tenantContext.UserName ?? "", visit.ScheduledAt,
            visit.Status, visit.CustomerFeedback, visit.AgentNotes, visit.Rating
        ), "Site visit scheduled."));
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<ApiResponse<string>>> UpdateStatus(Guid id, UpdateSiteVisitStatusRequest req, CancellationToken ct)
    {
        var visit = await _db.SiteVisits.FirstOrDefaultAsync(v => v.Id == id, ct);
        if (visit is null) return NotFound(ApiResponse<string>.Fail("Site visit not found."));

        visit.Status = req.Status;
        visit.CustomerFeedback = req.CustomerFeedback;
        visit.AgentNotes = req.AgentNotes;
        visit.Rating = req.Rating;

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Site visit updated."));
    }
}
