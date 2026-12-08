using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Domain.Entities;

public class User : BaseEntity
{
    public Guid? TenantId { get; set; } // Null for SuperAdmin
    public Tenant? Tenant { get; set; }

    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public UserRole Role { get; set; } = UserRole.Agent;
    public bool IsActive { get; set; } = true;
    public string? AvatarUrl { get; set; }
    public string? PasswordResetToken { get; set; }
    public DateTime? PasswordResetTokenExpiresAt { get; set; }
    public DateTime? LastLoginAt { get; set; }

    public ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();
    public ICollection<Lead> AssignedLeads { get; set; } = new List<Lead>();
    public ICollection<FollowUp> AssignedFollowUps { get; set; } = new List<FollowUp>();
    public ICollection<SiteVisit> AssignedSiteVisits { get; set; } = new List<SiteVisit>();
}

public class RefreshToken : BaseEntity
{
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
    public bool IsRevoked { get; set; }
    public string? ReplacedByToken { get; set; }
}
