using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Domain.Entities;

public class Lead : TenantEntity
{
    public string CustomerName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public decimal? BudgetMin { get; set; }
    public decimal? BudgetMax { get; set; }
    public string? PreferredLocation { get; set; }

    public Guid? InterestedPropertyId { get; set; }
    public Property? InterestedProperty { get; set; }

    public LeadSource Source { get; set; } = LeadSource.Website;
    public LeadTemperature Temperature { get; set; } = LeadTemperature.Warm;
    public LeadStatus Status { get; set; } = LeadStatus.New;

    public Guid? AssignedToUserId { get; set; }
    public User? AssignedToUser { get; set; }
    public decimal? DealValue { get; set; }
    public DateTime? ConvertedAt { get; set; }

    public ICollection<LeadNote> Notes { get; set; } = new List<LeadNote>();
    public ICollection<FollowUp> FollowUps { get; set; } = new List<FollowUp>();
    public ICollection<SiteVisit> SiteVisits { get; set; } = new List<SiteVisit>();
}

public class LeadNote : TenantEntity
{
    public Guid LeadId { get; set; }
    public Lead? Lead { get; set; }
    public Guid CreatedByUserId { get; set; }
    public string CreatedByName { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
}
