using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Application.DTOs;

// Follow-up DTOs
public record FollowUpDto(
    Guid Id,
    Guid LeadId,
    string LeadCustomerName,
    string LeadPhone,
    Guid AssignedToUserId,
    string AssignedToName,
    FollowUpType Type,
    FollowUpStatus Status,
    DateTime ScheduledAt,
    DateTime? CompletedAt,
    string Notes,
    string? Outcome
);

public record CreateFollowUpRequest(
    Guid LeadId,
    Guid? AssignedToUserId,
    FollowUpType Type,
    DateTime ScheduledAt,
    string Notes
);

public record CompleteFollowUpRequest(FollowUpStatus Status, string? Outcome);

// Site Visit DTOs
public record SiteVisitDto(
    Guid Id,
    Guid LeadId,
    string LeadCustomerName,
    string LeadPhone,
    Guid PropertyId,
    string PropertyTitle,
    string PropertyLocality,
    Guid AssignedAgentId,
    string AssignedAgentName,
    DateTime ScheduledAt,
    SiteVisitStatus Status,
    string? CustomerFeedback,
    string? AgentNotes,
    int? Rating
);

public record CreateSiteVisitRequest(
    Guid LeadId,
    Guid PropertyId,
    Guid? AssignedAgentId,
    DateTime ScheduledAt,
    string? AgentNotes
);

public record UpdateSiteVisitStatusRequest(
    SiteVisitStatus Status,
    string? CustomerFeedback,
    string? AgentNotes,
    int? Rating
);

// Team DTOs
public record TeamMemberDto(
    Guid Id,
    string FullName,
    string Email,
    string Phone,
    UserRole Role,
    bool IsActive,
    DateTime? LastLoginAt,
    int AssignedLeadsCount,
    int ConvertedLeadsCount,
    int ScheduledSiteVisitsCount
);

public record CreateTeamMemberRequest(
    string FullName,
    string Email,
    string Phone,
    string Password,
    UserRole Role
);

public record UpdateTeamMemberRequest(
    string FullName,
    string Phone,
    UserRole Role,
    bool IsActive
);
