using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Domain.Entities;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        await RemoveDemoCompanyDataAsync(db);

        if (!await db.SubscriptionPlans.AnyAsync())
        {
            var plans = new List<SubscriptionPlan>
            {
                new()
                {
                    Name = "Free Trial",
                    Code = "TRIAL",
                    Description = "14-day free trial for Indian property dealers & agencies",
                    MonthlyPriceInr = 0,
                    YearlyPriceInr = 0,
                    MaxUsers = 3,
                    MaxProperties = 25,
                    MaxLeads = 100,
                    HasWhatsAppIntegration = false,
                    HasAdvancedReports = false
                },
                new()
                {
                    Name = "Starter",
                    Code = "STARTER",
                    Description = "Ideal for independent real estate agents & small brokers",
                    MonthlyPriceInr = 999,
                    YearlyPriceInr = 9990,
                    MaxUsers = 5,
                    MaxProperties = 100,
                    MaxLeads = 1000,
                    HasWhatsAppIntegration = false,
                    HasAdvancedReports = true
                },
                new()
                {
                    Name = "Professional",
                    Code = "PROFESSIONAL",
                    Description = "Built for growing real estate agencies & channel partners",
                    MonthlyPriceInr = 2499,
                    YearlyPriceInr = 24990,
                    MaxUsers = 20,
                    MaxProperties = 500,
                    MaxLeads = 10000,
                    HasWhatsAppIntegration = true,
                    HasAdvancedReports = true
                },
                new()
                {
                    Name = "Business",
                    Code = "BUSINESS",
                    Description = "Enterprise suite for builders, developers & multi-city brokerages",
                    MonthlyPriceInr = 4999,
                    YearlyPriceInr = 49990,
                    MaxUsers = 100,
                    MaxProperties = 5000,
                    MaxLeads = 100000,
                    HasWhatsAppIntegration = true,
                    HasAdvancedReports = true
                }
            };
            db.SubscriptionPlans.AddRange(plans);
            await db.SaveChangesAsync();
        }

        if (!await db.Users.AnyAsync(u => u.Role == UserRole.SuperAdmin))
        {
            db.Users.Add(new User
            {
                FullName = "Platform Super Admin",
                Email = "superadmin@propertyprocrm.in",
                Phone = "+919876543210",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                Role = UserRole.SuperAdmin,
                IsActive = true
            });
            await db.SaveChangesAsync();
        }
    }

    /// <summary>
    /// Removes the previously seeded sample company and all of its dummy operational data.
    /// Companies created via register keep only the records they add themselves.
    /// </summary>
    private static async Task RemoveDemoCompanyDataAsync(AppDbContext db)
    {
        var demoTenantIds = await db.Tenants.IgnoreQueryFilters()
            .Where(t => t.Email == "admin@shreeganeshrealty.in" || t.Slug == "shree-ganesh-realty")
            .Select(t => t.Id)
            .ToListAsync();

        if (demoTenantIds.Count == 0)
            return;

        await db.FollowUps.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.SiteVisits.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.LeadNotes.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.ActivityLogs.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.Leads.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.PropertyImages.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.Properties.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();
        await db.PaymentTransactions.IgnoreQueryFilters().Where(x => demoTenantIds.Contains(x.TenantId)).ExecuteDeleteAsync();

        var demoUserIds = await db.Users.IgnoreQueryFilters()
            .Where(u => u.TenantId.HasValue && demoTenantIds.Contains(u.TenantId.Value))
            .Select(u => u.Id)
            .ToListAsync();

        if (demoUserIds.Count > 0)
        {
            await db.RefreshTokens.Where(r => demoUserIds.Contains(r.UserId)).ExecuteDeleteAsync();
            await db.Users.IgnoreQueryFilters().Where(u => demoUserIds.Contains(u.Id)).ExecuteDeleteAsync();
        }

        await db.Tenants.IgnoreQueryFilters().Where(t => demoTenantIds.Contains(t.Id)).ExecuteDeleteAsync();
    }
}
