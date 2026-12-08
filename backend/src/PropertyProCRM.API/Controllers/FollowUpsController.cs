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
public class FollowUpsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;

    public FollowUpsController(IAppDbContext db, ITenantContext tenantContext)
    {
        _db = db;
        _tenantContext = tenantContext;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<FollowUpDto>>>> GetAll([FromQuery] FollowUpStatus? status, CancellationToken ct)
    {
        var query = _db.FollowUps
            .Include(f => f.Lead)
            .Include(f => f.AssignedToUser)
            .AsQueryable();

        if (status.HasValue) query = query.Where(f => f.Status == status.Value);

        var items = await query
            .OrderBy(f => f.ScheduledAt)
            .Select(f => new FollowUpDto(
                f.Id, f.LeadId,
                f.Lead != null ? f.Lead.CustomerName : "",
                f.Lead != null ? f.Lead.Phone : "",
                f.AssignedToUserId,
                f.AssignedToUser != null ? f.AssignedToUser.FullName : "",
                f.Type, f.Status, f.ScheduledAt, f.CompletedAt, f.Notes, f.Outcome
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<List<FollowUpDto>>.Ok(items));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<FollowUpDto>>> Create(CreateFollowUpRequest req, CancellationToken ct)
    {
        var followUp = new FollowUp
        {
            LeadId = req.LeadId,
            AssignedToUserId = req.AssignedToUserId ?? _tenantContext.UserId ?? Guid.Empty,
            Type = req.Type,
            Status = FollowUpStatus.Pending,
            ScheduledAt = req.ScheduledAt,
            Notes = req.Notes.Trim()
        };

        _db.FollowUps.Add(followUp);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<FollowUpDto>.Ok(new FollowUpDto(
            followUp.Id, followUp.LeadId, "", "", followUp.AssignedToUserId,
            _tenantContext.UserName ?? "", followUp.Type, followUp.Status,
            followUp.ScheduledAt, followUp.CompletedAt, followUp.Notes, followUp.Outcome
        ), "Follow-up scheduled."));
    }

    [HttpPatch("{id:guid}/status")]
    public async Task<ActionResult<ApiResponse<string>>> UpdateStatus(Guid id, CompleteFollowUpRequest req, CancellationToken ct)
    {
        var item = await _db.FollowUps.FirstOrDefaultAsync(f => f.Id == id, ct);
        if (item is null) return NotFound(ApiResponse<string>.Fail("Follow-up not found."));

        item.Status = req.Status;
        item.Outcome = req.Outcome;
        if (req.Status == FollowUpStatus.Completed)
            item.CompletedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Follow-up updated."));
    }
}
