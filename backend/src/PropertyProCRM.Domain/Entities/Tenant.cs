using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Domain.Entities;

public class Tenant : BaseEntity
{
    public string CompanyName { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? City { get; set; }
    public string? State { get; set; }
    public string? GstNumber { get; set; }
    public string? ReraNumber { get; set; }
    public string? LogoUrl { get; set; }

    public TenantStatus Status { get; set; } = TenantStatus.Trial;
    public Guid SubscriptionPlanId { get; set; }
    public SubscriptionPlan? SubscriptionPlan { get; set; }
    public BillingCycle BillingCycle { get; set; } = BillingCycle.Monthly;
    public DateTime SubscriptionStartsAt { get; set; } = DateTime.UtcNow;
    public DateTime SubscriptionEndsAt { get; set; } = DateTime.UtcNow.AddDays(14);

    public ICollection<User> Users { get; set; } = new List<User>();
    public ICollection<PaymentTransaction> PaymentTransactions { get; set; } = new List<PaymentTransaction>();
}
