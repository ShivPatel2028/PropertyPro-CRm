using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Application.Common.Models;
using PropertyProCRM.Application.DTOs;
using PropertyProCRM.Domain.Entities;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "CompanyAdmin,Agent")]
public class PropertiesController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IPlanLimitService _planLimits;
    private readonly IFileStorageService _fileStorage;

    public PropertiesController(IAppDbContext db, ITenantContext tenantContext, IPlanLimitService planLimits, IFileStorageService fileStorage)
    {
        _db = db;
        _tenantContext = tenantContext;
        _planLimits = planLimits;
        _fileStorage = fileStorage;
    }

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<PropertyDto>>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] PropertyType? propertyType,
        [FromQuery] PropertyListingType? listingType,
        [FromQuery] PropertyStatus? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken ct = default)
    {
        var query = _db.Properties.Include(p => p.Images).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p => p.Title.ToLower().Contains(s) || p.City.ToLower().Contains(s) || p.Locality.ToLower().Contains(s));
        }

        if (propertyType.HasValue) query = query.Where(p => p.PropertyType == propertyType.Value);
        if (listingType.HasValue) query = query.Where(p => p.ListingType == listingType.Value);
        if (status.HasValue) query = query.Where(p => p.Status == status.Value);

        var total = await query.CountAsync(ct);
        var items = await query
            .OrderByDescending(p => p.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new PropertyDto(
                p.Id, p.Title, p.Description, p.PropertyType, p.ListingType, p.Status,
                p.Price, p.AreaSqFt, p.Bedrooms, p.Bathrooms, p.Facing, p.ReraId,
                p.City, p.Locality, p.FullAddress, p.PinCode, p.CreatedAt,
                p.Images.OrderBy(i => i.SortOrder).Select(i => new PropertyImageDto(i.Id, i.ImageUrl, i.FileName, i.IsPrimary, i.SortOrder)).ToList()
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<PagedResult<PropertyDto>>.Ok(new PagedResult<PropertyDto>
        {
            Items = items,
            TotalCount = total,
            Page = page,
            PageSize = pageSize
        }));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PropertyDto>>> GetById(Guid id, CancellationToken ct)
    {
        var p = await _db.Properties.Include(x => x.Images).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p is null) return NotFound(ApiResponse<PropertyDto>.Fail("Property not found."));

        return Ok(ApiResponse<PropertyDto>.Ok(new PropertyDto(
            p.Id, p.Title, p.Description, p.PropertyType, p.ListingType, p.Status,
            p.Price, p.AreaSqFt, p.Bedrooms, p.Bathrooms, p.Facing, p.ReraId,
            p.City, p.Locality, p.FullAddress, p.PinCode, p.CreatedAt,
            p.Images.OrderBy(i => i.SortOrder).Select(i => new PropertyImageDto(i.Id, i.ImageUrl, i.FileName, i.IsPrimary, i.SortOrder)).ToList()
        )));
    }

    [HttpPost]
    public async Task<ActionResult<ApiResponse<PropertyDto>>> Create(CreatePropertyRequest req, CancellationToken ct)
    {
        if (_tenantContext.TenantId.HasValue)
            await _planLimits.EnsureCanAddPropertyAsync(_tenantContext.TenantId.Value, ct);

        var prop = new Property
        {
            Title = req.Title.Trim(),
            Description = req.Description.Trim(),
            PropertyType = req.PropertyType,
            ListingType = req.ListingType,
            Status = req.Status,
            Price = req.Price,
            AreaSqFt = req.AreaSqFt,
            Bedrooms = req.Bedrooms,
            Bathrooms = req.Bathrooms,
            Facing = req.Facing,
            ReraId = req.ReraId,
            City = req.City.Trim(),
            Locality = req.Locality.Trim(),
            FullAddress = req.FullAddress.Trim(),
            PinCode = req.PinCode,
            CreatedByUserId = _tenantContext.UserId
        };

        _db.Properties.Add(prop);
        _db.ActivityLogs.Add(new ActivityLog
        {
            UserId = _tenantContext.UserId,
            UserName = _tenantContext.UserName ?? "User",
            Action = "Created",
            EntityType = "Property",
            EntityId = prop.Id,
            Description = $"Added property: {prop.Title} ({prop.City})"
        });

        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<PropertyDto>.Ok(new PropertyDto(
            prop.Id, prop.Title, prop.Description, prop.PropertyType, prop.ListingType, prop.Status,
            prop.Price, prop.AreaSqFt, prop.Bedrooms, prop.Bathrooms, prop.Facing, prop.ReraId,
            prop.City, prop.Locality, prop.FullAddress, prop.PinCode, prop.CreatedAt, Array.Empty<PropertyImageDto>()
        ), "Property created successfully."));
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PropertyDto>>> Update(Guid id, CreatePropertyRequest req, CancellationToken ct)
    {
        var prop = await _db.Properties.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id, ct);
        if (prop is null) return NotFound(ApiResponse<PropertyDto>.Fail("Property not found."));

        prop.Title = req.Title.Trim();
        prop.Description = req.Description.Trim();
        prop.PropertyType = req.PropertyType;
        prop.ListingType = req.ListingType;
        prop.Status = req.Status;
        prop.Price = req.Price;
        prop.AreaSqFt = req.AreaSqFt;
        prop.Bedrooms = req.Bedrooms;
        prop.Bathrooms = req.Bathrooms;
        prop.Facing = req.Facing;
        prop.ReraId = req.ReraId;
        prop.City = req.City.Trim();
        prop.Locality = req.Locality.Trim();
        prop.FullAddress = req.FullAddress.Trim();
        prop.PinCode = req.PinCode;

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<PropertyDto>.Ok(new PropertyDto(
            prop.Id, prop.Title, prop.Description, prop.PropertyType, prop.ListingType, prop.Status,
            prop.Price, prop.AreaSqFt, prop.Bedrooms, prop.Bathrooms, prop.Facing, prop.ReraId,
            prop.City, prop.Locality, prop.FullAddress, prop.PinCode, prop.CreatedAt,
            prop.Images.Select(i => new PropertyImageDto(i.Id, i.ImageUrl, i.FileName, i.IsPrimary, i.SortOrder)).ToList()
        ), "Property updated."));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<string>>> Delete(Guid id, CancellationToken ct)
    {
        var prop = await _db.Properties.FirstOrDefaultAsync(p => p.Id == id, ct);
        if (prop is null) return NotFound(ApiResponse<string>.Fail("Property not found."));

        prop.IsDeleted = true;
        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Property deleted."));
    }

    [HttpPost("{id:guid}/images")]
    public async Task<ActionResult<ApiResponse<List<PropertyImageDto>>>> UploadImages(Guid id, [FromForm] List<IFormFile> files, CancellationToken ct)
    {
        var prop = await _db.Properties.Include(p => p.Images).FirstOrDefaultAsync(p => p.Id == id, ct);
        if (prop is null) return NotFound(ApiResponse<List<PropertyImageDto>>.Fail("Property not found."));

        var uploaded = new List<PropertyImageDto>();
        var nextOrder = prop.Images.Count;

        foreach (var file in files.Where(f => f.Length > 0))
        {
            await using var stream = file.OpenReadStream();
            var url = await _fileStorage.SaveFileAsync(stream, file.FileName, $"properties/{id}", ct);
            var img = new PropertyImage
            {
                PropertyId = id,
                ImageUrl = url,
                FileName = file.FileName,
                IsPrimary = prop.Images.Count == 0 && uploaded.Count == 0,
                SortOrder = nextOrder++
            };
            _db.PropertyImages.Add(img);
            uploaded.Add(new PropertyImageDto(img.Id, img.ImageUrl, img.FileName, img.IsPrimary, img.SortOrder));
        }

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<List<PropertyImageDto>>.Ok(uploaded, "Images uploaded."));
    }
}
