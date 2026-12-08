namespace PropertyProCRM.Domain.Enums;

public enum UserRole
{
    SuperAdmin = 0,
    CompanyAdmin = 1,
    Agent = 2
}

public enum TenantStatus
{
    Trial = 0,
    Active = 1,
    Suspended = 2,
    Expired = 3
}

public enum BillingCycle
{
    Monthly = 0,
    Yearly = 1
}

public enum PaymentStatus
{
    Pending = 0,
    Paid = 1,
    Failed = 2,
    Refunded = 3
}

public enum PropertyType
{
    Apartment = 0,
    Villa = 1,
    Plot = 2,
    Commercial = 3,
    Penthouse = 4,
    BuilderFloor = 5,
    Farmhouse = 6
}

public enum PropertyListingType
{
    Sale = 0,
    Rent = 1
}

public enum PropertyStatus
{
    Available = 0,
    Reserved = 1,
    Sold = 2,
    Rented = 3,
    Inactive = 4
}

public enum LeadTemperature
{
    Hot = 0,
    Warm = 1,
    Cold = 2
}

public enum LeadStatus
{
    New = 0,
    Contacted = 1,
    SiteVisitScheduled = 2,
    Negotiation = 3,
    Converted = 4,
    Lost = 5
}

public enum LeadSource
{
    Website = 0,
    MagicBricks = 1,
    NinetyNineAcres = 2,
    HousingCom = 3,
    Referral = 4,
    WalkIn = 5,
    WhatsApp = 6,
    SocialMedia = 7,
    Other = 8
}

public enum FollowUpStatus
{
    Pending = 0,
    Completed = 1,
    Missed = 2,
    Cancelled = 3
}

public enum FollowUpType
{
    Call = 0,
    WhatsApp = 1,
    Email = 2,
    Meeting = 3
}

public enum SiteVisitStatus
{
    Scheduled = 0,
    Completed = 1,
    Cancelled = 2,
    NoShow = 3,
    Rescheduled = 4
}
