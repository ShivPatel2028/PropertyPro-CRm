using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Domain.Common;
using PropertyProCRM.Domain.Entities;

namespace PropertyProCRM.Infrastructure.Persistence;

public class AppDbContext : DbContext, IAppDbContext
{
    private readonly ITenantContext _tenantContext;

    public AppDbContext(DbContextOptions<AppDbContext> options, ITenantContext tenantContext)
        : base(options)
    {
        _tenantContext = tenantContext;
    }

    public DbSet<SubscriptionPlan> SubscriptionPlans => Set<SubscriptionPlan>();
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Property> Properties => Set<Property>();
    public DbSet<PropertyImage> PropertyImages => Set<PropertyImage>();
    public DbSet<Lead> Leads => Set<Lead>();
    public DbSet<LeadNote> LeadNotes => Set<LeadNote>();
    public DbSet<FollowUp> FollowUps => Set<FollowUp>();
    public DbSet<SiteVisit> SiteVisits => Set<SiteVisit>();
    public DbSet<PaymentTransaction> PaymentTransactions => Set<PaymentTransaction>();
    public DbSet<ActivityLog> ActivityLogs => Set<ActivityLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<SubscriptionPlan>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.MonthlyPriceInr).HasPrecision(18, 2);
            e.Property(x => x.YearlyPriceInr).HasPrecision(18, 2);
        });

        modelBuilder.Entity<Tenant>(e =>
        {
            e.HasIndex(x => x.Slug).IsUnique();
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.SubscriptionPlan)
                .WithMany(p => p.Tenants)
                .HasForeignKey(x => x.SubscriptionPlanId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.HasOne(x => x.Tenant)
                .WithMany(t => t.Users)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<RefreshToken>(e =>
        {
            e.HasIndex(x => x.Token).IsUnique();
            e.HasOne(x => x.User)
                .WithMany(u => u.RefreshTokens)
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Property>(e =>
        {
            e.Property(x => x.Price).HasPrecision(18, 2);
            e.Property(x => x.AreaSqFt).HasPrecision(18, 2);
            e.HasIndex(x => new { x.TenantId, x.City, x.Status });
        });

        modelBuilder.Entity<PropertyImage>(e =>
        {
            e.HasOne(x => x.Property)
                .WithMany(p => p.Images)
                .HasForeignKey(x => x.PropertyId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Lead>(e =>
        {
            e.Property(x => x.BudgetMin).HasPrecision(18, 2);
            e.Property(x => x.BudgetMax).HasPrecision(18, 2);
            e.Property(x => x.DealValue).HasPrecision(18, 2);
            e.HasIndex(x => new { x.TenantId, x.Status, x.Temperature });
            e.HasOne(x => x.InterestedProperty)
                .WithMany(p => p.InterestedLeads)
                .HasForeignKey(x => x.InterestedPropertyId)
                .OnDelete(DeleteBehavior.SetNull);
            e.HasOne(x => x.AssignedToUser)
                .WithMany(u => u.AssignedLeads)
                .HasForeignKey(x => x.AssignedToUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<LeadNote>(e =>
        {
            e.HasOne(x => x.Lead)
                .WithMany(l => l.Notes)
                .HasForeignKey(x => x.LeadId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<FollowUp>(e =>
        {
            e.HasOne(x => x.Lead)
                .WithMany(l => l.FollowUps)
                .HasForeignKey(x => x.LeadId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.AssignedToUser)
                .WithMany(u => u.AssignedFollowUps)
                .HasForeignKey(x => x.AssignedToUserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SiteVisit>(e =>
        {
            e.HasOne(x => x.Lead)
                .WithMany(l => l.SiteVisits)
                .HasForeignKey(x => x.LeadId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Property)
                .WithMany(p => p.SiteVisits)
                .HasForeignKey(x => x.PropertyId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.AssignedAgent)
                .WithMany(u => u.AssignedSiteVisits)
                .HasForeignKey(x => x.AssignedAgentId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PaymentTransaction>(e =>
        {
            e.Property(x => x.AmountInr).HasPrecision(18, 2);
            e.HasOne(x => x.Tenant)
                .WithMany(t => t.PaymentTransactions)
                .HasForeignKey(x => x.TenantId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.SubscriptionPlan)
                .WithMany()
                .HasForeignKey(x => x.SubscriptionPlanId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Global Tenant Isolation + Soft Delete Query Filters
        modelBuilder.Entity<Property>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<PropertyImage>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<Lead>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<LeadNote>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<FollowUp>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<SiteVisit>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<ActivityLog>().HasQueryFilter(x => !x.IsDeleted && (_tenantContext.IsSuperAdmin || x.TenantId == _tenantContext.TenantId));
        modelBuilder.Entity<User>().HasQueryFilter(x => !x.IsDeleted);
        modelBuilder.Entity<Tenant>().HasQueryFilter(x => !x.IsDeleted);
        modelBuilder.Entity<SubscriptionPlan>().HasQueryFilter(x => !x.IsDeleted);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = DateTime.UtcNow;
            }
        }

        foreach (var entry in ChangeTracker.Entries<ITenantEntity>())
        {
            if (entry.State == EntityState.Added && entry.Entity.TenantId == Guid.Empty && _tenantContext.TenantId.HasValue)
            {
                entry.Entity.TenantId = _tenantContext.TenantId.Value;
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }
}
