using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Domain.Entities;

public class Property : TenantEntity
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public PropertyType PropertyType { get; set; }
    public PropertyListingType ListingType { get; set; }
    public PropertyStatus Status { get; set; } = PropertyStatus.Available;

    public decimal Price { get; set; }
    public decimal AreaSqFt { get; set; }
    public int? Bedrooms { get; set; }
    public int? Bathrooms { get; set; }
    public string? Facing { get; set; }
    public string? ReraId { get; set; }

    public string City { get; set; } = string.Empty;
    public string Locality { get; set; } = string.Empty;
    public string FullAddress { get; set; } = string.Empty;
    public string? PinCode { get; set; }

    public Guid? CreatedByUserId { get; set; }
    public ICollection<PropertyImage> Images { get; set; } = new List<PropertyImage>();
    public ICollection<Lead> InterestedLeads { get; set; } = new List<Lead>();
    public ICollection<SiteVisit> SiteVisits { get; set; } = new List<SiteVisit>();
}

public class PropertyImage : TenantEntity
{
    public Guid PropertyId { get; set; }
    public Property? Property { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public bool IsPrimary { get; set; }
    public int SortOrder { get; set; }
}
