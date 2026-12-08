using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Application.DTOs;

// Property DTOs
public record PropertyDto(
    Guid Id,
    string Title,
    string Description,
    PropertyType PropertyType,
    PropertyListingType ListingType,
    PropertyStatus Status,
    decimal Price,
    decimal AreaSqFt,
    int? Bedrooms,
    int? Bathrooms,
    string? Facing,
    string? ReraId,
    string City,
    string Locality,
    string FullAddress,
    string? PinCode,
    DateTime CreatedAt,
    IReadOnlyList<PropertyImageDto> Images
);

public record PropertyImageDto(Guid Id, string ImageUrl, string FileName, bool IsPrimary, int SortOrder);

public record CreatePropertyRequest(
    string Title,
    string Description,
    PropertyType PropertyType,
    PropertyListingType ListingType,
    PropertyStatus Status,
    decimal Price,
    decimal AreaSqFt,
    int? Bedrooms,
    int? Bathrooms,
    string? Facing,
    string? ReraId,
    string City,
    string Locality,
    string FullAddress,
    string? PinCode
);

// Lead DTOs
public record LeadDto(
    Guid Id,
    string CustomerName,
    string Phone,
    string? Email,
    decimal? BudgetMin,
    decimal? BudgetMax,
    string? PreferredLocation,
    Guid? InterestedPropertyId,
    string? InterestedPropertyTitle,
    LeadSource Source,
    LeadTemperature Temperature,
    LeadStatus Status,
    Guid? AssignedToUserId,
    string? AssignedToName,
    decimal? DealValue,
    DateTime? ConvertedAt,
    DateTime CreatedAt
);

public record CreateLeadRequest(
    string CustomerName,
    string Phone,
    string? Email,
    decimal? BudgetMin,
    decimal? BudgetMax,
    string? PreferredLocation,
    Guid? InterestedPropertyId,
    LeadSource Source,
    LeadTemperature Temperature,
    LeadStatus Status,
    Guid? AssignedToUserId,
    decimal? DealValue
);

public record LeadNoteDto(Guid Id, Guid LeadId, string CreatedByName, string Content, DateTime CreatedAt);
public record CreateLeadNoteRequest(string Content);
