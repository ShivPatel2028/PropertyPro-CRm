using PropertyProCRM.Domain.Common;

namespace PropertyProCRM.Domain.Entities;

public class SubscriptionPlan : BaseEntity
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty; // TRIAL, STARTER, PROFESSIONAL, BUSINESS
    public string Description { get; set; } = string.Empty;
    public decimal MonthlyPriceInr { get; set; }
    public decimal YearlyPriceInr { get; set; }
    public int MaxUsers { get; set; }
    public int MaxProperties { get; set; }
    public int MaxLeads { get; set; }
    public bool HasWhatsAppIntegration { get; set; }
    public bool HasAdvancedReports { get; set; }
    public bool IsActive { get; set; } = true;

    public ICollection<Tenant> Tenants { get; set; } = new List<Tenant>();
}
