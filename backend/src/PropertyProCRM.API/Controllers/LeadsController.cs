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
public class LeadsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IPlanLimitService _planLimits;

    public LeadsController(IAppDbContext db, ITenantContext tenantContext, IPlanLimitService planLimits)
    {
        _db = db;
        _tenantContext = tenantContext;
        _planLimits = planLimits;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<LeadDto>>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] LeadTemperature? temperature,
        [FromQuery] LeadStatus? status,
        [FromQuery] Guid? assignedToUserId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken ct = default)
    {
        var query = _db.Leads
            .Include(l => l.InterestedProperty)
            .Include(l => l.AssignedToUser)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(l => l.CustomerName.ToLower().Contains(s) || l.Phone.Contains(s) || (l.Email != null && l.Email.ToLower().Contains(s)));
        }

        if (temperature.HasValue) query = query.Where(l => l.Temperature == temperature.Value);
        if (status.HasValue) query = query.Where(l => l.Status == status.Value);
        if (assignedToUserId.HasValue) query = query.Where(l => l.AssignedToUserId == assignedToUserId.Value);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(l => new LeadDto(
                l.Id, l.CustomerName, l.Phone, l.Email, l.BudgetMin, l.BudgetMax, l.PreferredLocation,
                l.InterestedPropertyId, l.InterestedProperty != null ? l.InterestedProperty.Title : null,
                l.Source, l.Temperature, l.Status,
                l.AssignedToUserId, l.AssignedToUser != null ? l.AssignedToUser.FullName : null,
                l.DealValue, l.ConvertedAt, l.CreatedAt
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<PagedResult<LeadDto>>.Ok(new PagedResult<LeadDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        }));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<LeadDto>>> Create(CreateLeadRequest req, CancellationToken ct)
    {
        if (_tenantContext.TenantId.HasValue)
            await _planLimits.EnsureCanAddLeadAsync(_tenantContext.TenantId.Value, ct);

        var lead = new Lead
        {
            CustomerName = req.CustomerName.Trim(),
            Phone = req.Phone.Trim(),
            Email = req.Email?.Trim(),
            BudgetMin = req.BudgetMin,
            BudgetMax = req.BudgetMax,
            PreferredLocation = req.PreferredLocation,
            InterestedPropertyId = req.InterestedPropertyId,
            Source = req.Source,
            Temperature = req.Temperature,
            Status = req.Status,
            AssignedToUserId = req.AssignedToUserId ?? _tenantContext.UserId,
            DealValue = req.DealValue,
            ConvertedAt = req.Status == LeadStatus.Converted ? DateTime.UtcNow : null
        };

        _db.Leads.Add(lead);
        _db.ActivityLogs.Add(new ActivityLog
        {
            UserId = _tenantContext.UserId,
            UserName = _tenantContext.UserName ?? "User",
            Action = "Created",
            EntityType = "Lead",
            EntityId = lead.Id,
            Description = $"Added lead: {lead.CustomerName} ({lead.Temperature})"
        });

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<LeadDto>.Ok(new LeadDto(
            lead.Id, lead.CustomerName, lead.Phone, lead.Email, lead.BudgetMin, lead.BudgetMax,
            lead.PreferredLocation, lead.InterestedPropertyId, null, lead.Source, lead.Temperature,
            lead.Status, lead.AssignedToUserId, null, lead.DealValue, lead.ConvertedAt, lead.CreatedAt
        ), "Lead created."));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<LeadDto>>> Update(Guid id, CreateLeadRequest req, CancellationToken ct)
    {
        var lead = await _db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound(ApiResponse<LeadDto>.Fail("Lead not found."));

        var wasConverted = lead.Status == LeadStatus.Converted;
        lead.CustomerName = req.CustomerName.Trim();
        lead.Phone = req.Phone.Trim();
        lead.Email = req.Email?.Trim();
        lead.BudgetMin = req.BudgetMin;
        lead.BudgetMax = req.BudgetMax;
        lead.PreferredLocation = req.PreferredLocation;
        lead.InterestedPropertyId = req.InterestedPropertyId;
        lead.Source = req.Source;
        lead.Temperature = req.Temperature;
        lead.Status = req.Status;
        lead.AssignedToUserId = req.AssignedToUserId;
        lead.DealValue = req.DealValue;

        if (!wasConverted && req.Status == LeadStatus.Converted)
            lead.ConvertedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<LeadDto>.Ok(new LeadDto(
            lead.Id, lead.CustomerName, lead.Phone, lead.Email, lead.BudgetMin, lead.BudgetMax,
            lead.PreferredLocation, lead.InterestedPropertyId, null, lead.Source, lead.Temperature,
            lead.Status, lead.AssignedToUserId, null, lead.DealValue, lead.ConvertedAt, lead.CreatedAt
        ), "Lead updated."));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<string>>> Delete(Guid id, CancellationToken ct)
    {
        var lead = await _db.Leads.FirstOrDefaultAsync(l => l.Id == id, ct);
        if (lead is null) return NotFound(ApiResponse<string>.Fail("Lead not found."));

        lead.IsDeleted = true;
        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Lead deleted."));
    }

    [HttpGet("{id:guid}/notes")]
    public async Task<ActionResult<ApiResponse<List<LeadNoteDto>>>> GetNotes(Guid id, CancellationToken ct)
    {
        var notes = await _db.LeadNotes
            .Where(n => n.LeadId == id)
            .OrderByDescending(n => n.CreatedAt)
            .Select(n => new LeadNoteDto(n.Id, n.LeadId, n.CreatedByName, n.Content, n.CreatedAt))
            .ToListAsync(ct);
        return Ok(ApiResponse<List<LeadNoteDto>>.Ok(notes));
    }

    [HttpPost("{id:guid}/notes")]
    public async Task<ActionResult<ApiResponse<LeadNoteDto>>> AddNote(Guid id, CreateLeadNoteRequest req, CancellationToken ct)
    {
        var note = new LeadNote
        {
            LeadId = id,
            CreatedByUserId = _tenantContext.UserId ?? Guid.Empty,
            CreatedByName = _tenantContext.UserName ?? "User",
            Content = req.Content.Trim()
        };
        _db.LeadNotes.Add(note);
        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<LeadNoteDto>.Ok(new LeadNoteDto(note.Id, note.LeadId, note.CreatedByName, note.Content, note.CreatedAt)));
    }
}
