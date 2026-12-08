using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Application.DTOs;

// Auth DTOs
public record RegisterCompanyRequest(
    string CompanyName,
    string FullName,
    string Email,
    string Phone,
    string Password,
    string? City,
    string? State,
    string? ReraNumber,
    string? GstNumber,
    string PlanCode = "TRIAL"
);

public record LoginRequest(string Email, string Password);
public record RefreshTokenRequest(string RefreshToken);
public record ForgotPasswordRequest(string Email);
public record ResetPasswordRequest(string Email, string Token, string NewPassword);

public record AuthResponse(
    string AccessToken,
    string RefreshToken,
    DateTime ExpiresAt,
    UserProfileDto User
);

public record UserProfileDto(
    Guid Id,
    Guid? TenantId,
    string? CompanyName,
    string FullName,
    string Email,
    string Phone,
    UserRole Role,
    string? PlanName,
    TenantStatus? TenantStatus,
    DateTime? SubscriptionEndsAt
);

// Dashboard DTOs
public record DashboardSummaryDto(
    int TotalProperties,
    int AvailableProperties,
    int ActiveLeads,
    int ConvertedLeads,
    int PendingFollowUps,
    int ScheduledSiteVisits,
    decimal TotalPipelineValue,
    decimal ConvertedRevenue,
    IReadOnlyList<MonthlyStatDto> MonthlyStats,
    IReadOnlyList<LeadStatusCountDto> LeadPipeline,
    IReadOnlyList<ActivityLogDto> RecentActivities
);

public record MonthlyStatDto(string Month, int NewLeads, int ConvertedLeads, decimal Revenue);
public record LeadStatusCountDto(string Status, int Count);
public record ActivityLogDto(Guid Id, string UserName, string Action, string EntityType, string Description, DateTime CreatedAt);
