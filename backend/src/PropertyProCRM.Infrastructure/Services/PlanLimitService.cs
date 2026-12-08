using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Infrastructure.Services;

public class PlanLimitService : IPlanLimitService
{
    private readonly IAppDbContext _db;

    public PlanLimitService(IAppDbContext db) => _db = db;

    private async Task<(Domain.Entities.Tenant Tenant, Domain.Entities.SubscriptionPlan Plan)> GetTenantAndPlanAsync(Guid tenantId, CancellationToken ct)
    {
        var tenant = await _db.Tenants
            .Include(t => t.SubscriptionPlan)
            .FirstOrDefaultAsync(t => t.Id == tenantId, ct)
            ?? throw new InvalidOperationException("Tenant not found.");

        if (tenant.Status == TenantStatus.Suspended)
            throw new InvalidOperationException("Your company account is suspended. Please contact support.");

        if (tenant.SubscriptionEndsAt < DateTime.UtcNow && tenant.Status != TenantStatus.Active)
            throw new InvalidOperationException("Your subscription or trial has expired. Please upgrade your plan.");

        var plan = tenant.SubscriptionPlan ?? throw new InvalidOperationException("Subscription plan not found.");
        return (tenant, plan);
    }

    public async Task EnsureCanAddUserAsync(Guid tenantId, CancellationToken ct = default)
    {
        var (_, plan) = await GetTenantAndPlanAsync(tenantId, ct);
        var count = await _db.Users.CountAsync(u => u.TenantId == tenantId, ct);
        if (count >= plan.MaxUsers)
            throw new InvalidOperationException($"User limit ({plan.MaxUsers}) reached for your {plan.Name} plan. Upgrade to add more team members.");
    }

    public async Task EnsureCanAddPropertyAsync(Guid tenantId, CancellationToken ct = default)
    {
        var (_, plan) = await GetTenantAndPlanAsync(tenantId, ct);
        var count = await _db.Properties.IgnoreQueryFilters().CountAsync(p => p.TenantId == tenantId && !p.IsDeleted, ct);
        if (count >= plan.MaxProperties)
            throw new InvalidOperationException($"Property limit ({plan.MaxProperties}) reached for your {plan.Name} plan. Upgrade to add more properties.");
    }

    public async Task EnsureCanAddLeadAsync(Guid tenantId, CancellationToken ct = default)
    {
        var (_, plan) = await GetTenantAndPlanAsync(tenantId, ct);
        var count = await _db.Leads.IgnoreQueryFilters().CountAsync(l => l.TenantId == tenantId && !l.IsDeleted, ct);
        if (count >= plan.MaxLeads)
            throw new InvalidOperationException($"Lead limit ({plan.MaxLeads}) reached for your {plan.Name} plan. Upgrade to add more leads.");
    }
}
