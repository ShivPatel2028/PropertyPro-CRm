using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Domain.Entities;

namespace PropertyProCRM.Application.Common.Interfaces;

public interface IAppDbContext
{
    DbSet<SubscriptionPlan> SubscriptionPlans { get; }
    DbSet<Tenant> Tenants { get; }
    DbSet<User> Users { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    DbSet<Property> Properties { get; }
    DbSet<PropertyImage> PropertyImages { get; }
    DbSet<Lead> Leads { get; }
    DbSet<LeadNote> LeadNotes { get; }
    DbSet<FollowUp> FollowUps { get; }
    DbSet<SiteVisit> SiteVisits { get; }
    DbSet<PaymentTransaction> PaymentTransactions { get; }
    DbSet<ActivityLog> ActivityLogs { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
