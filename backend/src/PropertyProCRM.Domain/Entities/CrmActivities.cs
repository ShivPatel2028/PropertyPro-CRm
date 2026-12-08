using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Domain.Entities;

public class FollowUp : TenantEntity
{
    public Guid LeadId { get; set; }
    public Lead? Lead { get; set; }

    public Guid AssignedToUserId { get; set; }
    public User? AssignedToUser { get; set; }

    public FollowUpType Type { get; set; } = FollowUpType.Call;
    public FollowUpStatus Status { get; set; } = FollowUpStatus.Pending;
    public DateTime ScheduledAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string Notes { get; set; } = string.Empty;
    public string? Outcome { get; set; }
    public bool ReminderSent { get; set; }
}

public class SiteVisit : TenantEntity
{
    public Guid LeadId { get; set; }
    public Lead? Lead { get; set; }

    public Guid PropertyId { get; set; }
    public Property? Property { get; set; }

    public Guid AssignedAgentId { get; set; }
    public User? AssignedAgent { get; set; }

    public DateTime ScheduledAt { get; set; }
    public SiteVisitStatus Status { get; set; } = SiteVisitStatus.Scheduled;
    public string? CustomerFeedback { get; set; }
    public string? AgentNotes { get; set; }
    public int? Rating { get; set; }
}

public class PaymentTransaction : BaseEntity
{
    public Guid TenantId { get; set; }
    public Tenant? Tenant { get; set; }
    public Guid SubscriptionPlanId { get; set; }
    public SubscriptionPlan? SubscriptionPlan { get; set; }

    public decimal AmountInr { get; set; }
    public BillingCycle BillingCycle { get; set; }
    public PaymentStatus Status { get; set; } = PaymentStatus.Pending;
    public string PaymentGateway { get; set; } = "Razorpay";
    public string? RazorpayOrderId { get; set; }
    public string? RazorpayPaymentId { get; set; }
    public string? RazorpaySignature { get; set; }
    public DateTime? PaidAt { get; set; }
}

public class ActivityLog : TenantEntity
{
    public Guid? UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public Guid? EntityId { get; set; }
    public string Description { get; set; } = string.Empty;
}
