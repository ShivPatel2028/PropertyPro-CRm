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
public class AuthController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly IJwtService _jwt;
    private readonly IEmailService _email;
    private readonly ITenantContext _tenantContext;

    public AuthController(IAppDbContext db, IJwtService jwt, IEmailService email, ITenantContext tenantContext)
    {
        _db = db;
        _jwt = jwt;
        _email = email;
        _tenantContext = tenantContext;
    }

    [HttpPost("register-company")]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> RegisterCompany(RegisterCompanyRequest req, CancellationToken ct)
    {
        if (await _db.Users.AnyAsync(u => u.Email == req.Email.Trim().ToLower(), ct))
            return BadRequest(ApiResponse<AuthResponse>.Fail("Email is already registered."));

        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Code == req.PlanCode && p.IsActive, ct)
            ?? await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Code == "TRIAL", ct)
            ?? throw new InvalidOperationException("No subscription plans configured.");

        var slug = req.CompanyName.Trim().ToLower().Replace(" ", "-") + "-" + Guid.NewGuid().ToString("N")[..5];
        var tenant = new Tenant
        {
            CompanyName = req.CompanyName.Trim(),
            Slug = slug,
            Email = req.Email.Trim().ToLower(),
            Phone = req.Phone.Trim(),
            City = req.City,
            State = req.State,
            ReraNumber = req.ReraNumber,
            GstNumber = req.GstNumber,
            Status = plan.Code == "TRIAL" ? TenantStatus.Trial : TenantStatus.Active,
            SubscriptionPlanId = plan.Id,
            BillingCycle = BillingCycle.Monthly,
            SubscriptionStartsAt = DateTime.UtcNow,
            SubscriptionEndsAt = DateTime.UtcNow.AddDays(14)
        };
        _db.Tenants.Add(tenant);

        var user = new User
        {
            TenantId = tenant.Id,
            FullName = req.FullName.Trim(),
            Email = req.Email.Trim().ToLower(),
            Phone = req.Phone.Trim(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Role = UserRole.CompanyAdmin,
            IsActive = true
        };
        _db.Users.Add(user);

        var refreshToken = new RefreshToken
        {
            UserId = user.Id,
            Token = _jwt.GenerateRefreshToken(),
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        _db.RefreshTokens.Add(refreshToken);

        await _db.SaveChangesAsync(ct);

        await _email.SendEmailAsync(user.Email, "Welcome to PropertyPro CRM",
            $"<h2>Welcome {user.FullName}!</h2><p>Your workspace for <b>{tenant.CompanyName}</b> is ready.</p>", ct);

        return Ok(ApiResponse<AuthResponse>.Ok(BuildAuthResponse(user, tenant, plan, refreshToken.Token), "Company registered successfully."));
    }

    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> Login(LoginRequest req, CancellationToken ct)
    {
        var email = req.Email.Trim().ToLower();
        var user = await _db.Users
            .Include(u => u.Tenant)
            .ThenInclude(t => t!.SubscriptionPlan)
            .FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null || !BCrypt.Net.BCrypt.Verify(req.Password, user.PasswordHash))
            return Unauthorized(ApiResponse<AuthResponse>.Fail("Invalid email or password."));

        if (!user.IsActive)
            return Unauthorized(ApiResponse<AuthResponse>.Fail("Your account is deactivated."));

        if (user.Tenant is not null && user.Tenant.Status == TenantStatus.Suspended)
            return Unauthorized(ApiResponse<AuthResponse>.Fail("Company workspace is suspended."));

        user.LastLoginAt = DateTime.UtcNow;
        var refresh = new RefreshToken
        {
            UserId = user.Id,
            Token = _jwt.GenerateRefreshToken(),
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        _db.RefreshTokens.Add(refresh);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<AuthResponse>.Ok(BuildAuthResponse(user, user.Tenant, user.Tenant?.SubscriptionPlan, refresh.Token)));
    }

    [HttpPost("refresh")]
    public async Task<ActionResult<ApiResponse<AuthResponse>>> Refresh(RefreshTokenRequest req, CancellationToken ct)
    {
        var tokenEntity = await _db.RefreshTokens
            .Include(r => r.User)
            .ThenInclude(u => u!.Tenant)
            .ThenInclude(t => t!.SubscriptionPlan)
            .FirstOrDefaultAsync(r => r.Token == req.RefreshToken && !r.IsRevoked, ct);

        if (tokenEntity is null || tokenEntity.ExpiresAt < DateTime.UtcNow || tokenEntity.User is null)
            return Unauthorized(ApiResponse<AuthResponse>.Fail("Invalid or expired refresh token."));

        tokenEntity.IsRevoked = true;
        var newRefresh = new RefreshToken
        {
            UserId = tokenEntity.UserId,
            Token = _jwt.GenerateRefreshToken(),
            ExpiresAt = DateTime.UtcNow.AddDays(7)
        };
        tokenEntity.ReplacedByToken = newRefresh.Token;
        _db.RefreshTokens.Add(newRefresh);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<AuthResponse>.Ok(
            BuildAuthResponse(tokenEntity.User, tokenEntity.User.Tenant, tokenEntity.User.Tenant?.SubscriptionPlan, newRefresh.Token)));
    }

    [HttpPost("forgot-password")]
    public async Task<ActionResult<ApiResponse<string>>> ForgotPassword(ForgotPasswordRequest req, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == req.Email.Trim().ToLower(), ct);
        if (user is not null)
        {
            user.PasswordResetToken = Guid.NewGuid().ToString("N")[..8].ToUpperInvariant();
            user.PasswordResetTokenExpiresAt = DateTime.UtcNow.AddHours(1);
            await _db.SaveChangesAsync(ct);
            await _email.SendEmailAsync(user.Email, "Reset your PropertyPro CRM password",
                $"Your password reset code is: <b>{user.PasswordResetToken}</b>", ct);
        }
        return Ok(ApiResponse<string>.Ok("If the email exists, a reset code has been sent."));
    }

    [HttpPost("reset-password")]
    public async Task<ActionResult<ApiResponse<string>>> ResetPassword(ResetPasswordRequest req, CancellationToken ct)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == req.Email.Trim().ToLower(), ct);
        if (user is null || user.PasswordResetToken != req.Token || user.PasswordResetTokenExpiresAt < DateTime.UtcNow)
            return BadRequest(ApiResponse<string>.Fail("Invalid or expired reset token."));

        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.NewPassword);
        user.PasswordResetToken = null;
        user.PasswordResetTokenExpiresAt = null;
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<string>.Ok("Password reset successfully."));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<UserProfileDto>>> Me(CancellationToken ct)
    {
        var user = await _db.Users
            .Include(u => u.Tenant)
            .ThenInclude(t => t!.SubscriptionPlan)
            .FirstOrDefaultAsync(u => u.Id == _tenantContext.UserId, ct);

        if (user is null) return NotFound(ApiResponse<UserProfileDto>.Fail("User not found."));

        return Ok(ApiResponse<UserProfileDto>.Ok(new UserProfileDto(
            user.Id,
            user.TenantId,
            user.Tenant?.CompanyName,
            user.FullName,
            user.Email,
            user.Phone,
            user.Role,
            user.Tenant?.SubscriptionPlan?.Name,
            user.Tenant?.Status,
            user.Tenant?.SubscriptionEndsAt
        )));
    }

    private AuthResponse BuildAuthResponse(User user, Tenant? tenant, SubscriptionPlan? plan, string refreshToken)
    {
        var accessToken = _jwt.GenerateAccessToken(user);
        return new AuthResponse(
            accessToken,
            refreshToken,
            DateTime.UtcNow.AddMinutes(60),
            new UserProfileDto(
                user.Id,
                user.TenantId,
                tenant?.CompanyName,
                user.FullName,
                user.Email,
                user.Phone,
                user.Role,
                plan?.Name,
                tenant?.Status,
                tenant?.SubscriptionEndsAt
            )
        );
    }
}
