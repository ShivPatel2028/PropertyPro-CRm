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
public class TeamController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IPlanLimitService _planLimits;

    public TeamController(IAppDbContext db, ITenantContext tenantContext, IPlanLimitService planLimits)
    {
        _db = db;
        _tenantContext = tenantContext;
        _planLimits = planLimits;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<TeamMemberDto>>>> GetAll(CancellationToken ct)
    {
        var tenantId = _tenantContext.TenantId;
        var users = await _db.Users
            .Where(u => u.TenantId == tenantId)
            .Select(u => new TeamMemberDto(
                u.Id,
                u.FullName,
                u.Email,
                u.Phone,
                u.Role,
                u.IsActive,
                u.LastLoginAt,
                u.AssignedLeads.Count(l => !l.IsDeleted),
                u.AssignedLeads.Count(l => !l.IsDeleted && l.Status == LeadStatus.Converted),
                u.AssignedSiteVisits.Count(v => !v.IsDeleted && v.Status == SiteVisitStatus.Scheduled)
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<List<TeamMemberDto>>.Ok(users));
    }

    [HttpPost]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<TeamMemberDto>>> Create(CreateTeamMemberRequest req, CancellationToken ct)
    {
        if (_tenantContext.TenantId.HasValue)
            await _planLimits.EnsureCanAddUserAsync(_tenantContext.TenantId.Value, ct);

        var email = req.Email.Trim().ToLower();
        if (await _db.Users.AnyAsync(u => u.Email == email, ct))
            return BadRequest(ApiResponse<TeamMemberDto>.Fail("Email already exists."));

        if (req.Role == UserRole.SuperAdmin)
            return BadRequest(ApiResponse<TeamMemberDto>.Fail("Cannot assign SuperAdmin role."));

        var user = new User
        {
            TenantId = _tenantContext.TenantId,
            FullName = req.FullName.Trim(),
            Email = email,
            Phone = req.Phone.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = req.Role,
            IsActive = true
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<TeamMemberDto>.Ok(new TeamMemberDto(
            user.Id, user.FullName, user.Email, user.Phone, user.Role, user.IsActive, user.LastLoginAt, 0, 0, 0
        ), "Team member added."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<string>>> Update(Guid id, UpdateTeamMemberRequest req, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Id == id && u.TenantId == _tenantContext.TenantId, ct);
        if (user is null) return NotFound(ApiResponse<string>.Fail("Team member not found."));

        user.FullName = req.FullName.Trim();
        user.Phone = req.Phone.Trim();
        if (req.Role != UserRole.SuperAdmin) user.Role = req.Role;
        user.IsActive = req.IsActive;

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Team member updated."));
    }
}
