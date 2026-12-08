using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Infrastructure.Identity;

public class HttpTenantContext : ITenantContext
{
    private readonly IHttpContextAccessor _httpContextAccessor;

    public HttpTenantContext(IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
    }

    private ClaimsPrincipal? User => _httpContextAccessor.HttpContext?.User;

    public Guid? TenantId
    {
        get
        {
            var claim = User?.FindFirst("tenant_id")?.Value;
            return Guid.TryParse(claim, out var id) ? id : null;
        }
    }

    public Guid? UserId
    {
        get
        {
            var claim = User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return Guid.TryParse(claim, out var id) ? id : null;
        }
    }

    public string? UserEmail => User?.FindFirst(ClaimTypes.Email)?.Value;
    public string? UserName => User?.FindFirst(ClaimTypes.Name)?.Value;

    public UserRole? Role
    {
        get
        {
            var claim = User?.FindFirst(ClaimTypes.Role)?.Value;
            return Enum.TryParse<UserRole>(claim, out var role) ? role : null;
        }
    }

    public bool IsSuperAdmin => Role == UserRole.SuperAdmin;
}
