using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Application.DTOs;

// Reports DTOs
public record AgentPerformanceReportDto(
    Guid AgentId,
    string AgentName,
    int TotalLeads,
    int HotLeads,
    int ConvertedLeads,
    decimal ConversionRatePercent,
    int CompletedSiteVisits,
    decimal TotalDealValue
);

public record PropertyReportDto(
    string PropertyType,
    int TotalCount,
    int AvailableCount,
    int SoldOrRentedCount,
    decimal AveragePrice
);

public record ReportsOverviewDto(
    IReadOnlyList<MonthlyStatDto> MonthlyLeads,
    IReadOnlyList<AgentPerformanceReportDto> AgentPerformance,
    IReadOnlyList<PropertyReportDto> PropertyBreakdown
);

// Subscription & SuperAdmin DTOs
public record SubscriptionPlanDto(
    Guid Id,
    string Name,
    string Code,
    string Description,
    decimal MonthlyPriceInr,
    decimal YearlyPriceInr,
    int MaxUsers,
    int MaxProperties,
    int MaxLeads,
    bool HasWhatsAppIntegration,
    bool HasAdvancedReports,
    bool IsActive
);

public record CreatePlanRequest(
    string Name,
    string Code,
    string Description,
    decimal MonthlyPriceInr,
    decimal YearlyPriceInr,
    int MaxUsers,
    int MaxProperties,
    int MaxLeads,
    bool HasWhatsAppIntegration,
    bool HasAdvancedReports
);

public record CurrentSubscriptionDto(
    string CompanyName,
    TenantStatus Status,
    SubscriptionPlanDto Plan,
    BillingCycle BillingCycle,
    DateTime SubscriptionStartsAt,
    DateTime SubscriptionEndsAt,
    int CurrentUsersCount,
    int CurrentPropertiesCount,
    int CurrentLeadsCount
);

public record CreateOrderRequest(Guid PlanId, BillingCycle BillingCycle);
public record CreateOrderResponse(Guid TransactionId, string OrderId, decimal AmountInr, string Currency, string KeyId, bool IsTestMode);
public record VerifyPaymentRequest(Guid TransactionId, string RazorpayOrderId, string RazorpayPaymentId, string RazorpaySignature);

public record PaymentHistoryDto(
    Guid Id,
    string PlanName,
    decimal AmountInr,
    BillingCycle BillingCycle,
    PaymentStatus Status,
    string? RazorpayOrderId,
    string? RazorpayPaymentId,
    DateTime CreatedAt,
    DateTime? PaidAt
);

public record TenantSummaryDto(
    Guid Id,
    string CompanyName,
    string Email,
    string Phone,
    string? City,
    TenantStatus Status,
    string PlanName,
    DateTime SubscriptionEndsAt,
    int UsersCount,
    int PropertiesCount,
    int LeadsCount,
    DateTime CreatedAt
);

public record SuperAdminAnalyticsDto(
    int TotalTenants,
    int ActiveTenants,
    int TrialTenants,
    int SuspendedTenants,
    decimal TotalRevenueInr,
    int TotalUsersAcrossPlatform,
    int TotalPropertiesAcrossPlatform,
    int TotalLeadsAcrossPlatform
);

public record TenantDetailDto(
    Guid Id,
    string CompanyName,
    string Email,
    string Phone,
    string? City,
    string? State,
    string? ReraNumber,
    string? GstNumber,
    TenantStatus Status,
    string PlanName,
    DateTime SubscriptionStartsAt,
    DateTime SubscriptionEndsAt,
    DateTime CreatedAt,
    IReadOnlyList<TeamMemberDto> Team,
    IReadOnlyList<PropertyDto> Properties,
    IReadOnlyList<LeadDto> Leads,
    IReadOnlyList<FollowUpDto> FollowUps,
    IReadOnlyList<SiteVisitDto> SiteVisits
);
