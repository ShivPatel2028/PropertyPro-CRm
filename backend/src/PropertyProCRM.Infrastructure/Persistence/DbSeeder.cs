using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Domain.Entities;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Infrastructure.Persistence;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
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

        if (!await db.Tenants.AnyAsync())
        {
            var proPlan = await db.SubscriptionPlans.FirstAsync(p => p.Code == "PROFESSIONAL");
            var tenant = new Tenant
            {
                CompanyName = "Shree Ganesh Realty & Developers",
                Slug = "shree-ganesh-realty",
                Email = "admin@shreeganeshrealty.in",
                Phone = "+919820012345",
                City = "Pune",
                State = "Maharashtra",
                ReraNumber = "MAHARERA-A52100012345",
                GstNumber = "27AABCS1234F1Z5",
                Status = TenantStatus.Active,
                SubscriptionPlanId = proPlan.Id,
                BillingCycle = BillingCycle.Yearly,
                SubscriptionStartsAt = DateTime.UtcNow,
                SubscriptionEndsAt = DateTime.UtcNow.AddYears(1)
            };
            db.Tenants.Add(tenant);
            await db.SaveChangesAsync();

            var admin = new User
            {
                TenantId = tenant.Id,
                FullName = "Rajesh Sharma",
                Email = "admin@shreeganeshrealty.in",
                Phone = "+919820012345",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Demo@123"),
                Role = UserRole.CompanyAdmin,
                IsActive = true
            };

            var agent = new User
            {
                TenantId = tenant.Id,
                FullName = "Priya Deshmukh",
                Email = "priya@shreeganeshrealty.in",
                Phone = "+919820054321",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Agent@123"),
                Role = UserRole.Agent,
                IsActive = true
            };
            db.Users.AddRange(admin, agent);
            await db.SaveChangesAsync();

            var prop1 = new Property
            {
                TenantId = tenant.Id,
                Title = "3 BHK Luxury Apartment in Baner",
                Description = "Spacious east-facing 3 BHK flat with modular kitchen, 2 covered car parks, clubhouse & pool.",
                PropertyType = PropertyType.Apartment,
                ListingType = PropertyListingType.Sale,
                Status = PropertyStatus.Available,
                Price = 14500000,
                AreaSqFt = 1650,
                Bedrooms = 3,
                Bathrooms = 3,
                Facing = "East",
                ReraId = "P52100045678",
                City = "Pune",
                Locality = "Baner",
                FullAddress = "Plot 14, High Street Road, Baner, Pune",
                PinCode = "411045",
                CreatedByUserId = admin.Id
            };

            var prop2 = new Property
            {
                TenantId = tenant.Id,
                Title = "Commercial IT Office Space in Hinjewadi Phase 2",
                Description = "Grade-A furnished office space ready for immediate lease near Metro Station.",
                PropertyType = PropertyType.Commercial,
                ListingType = PropertyListingType.Rent,
                Status = PropertyStatus.Available,
                Price = 185000,
                AreaSqFt = 2400,
                City = "Pune",
                Locality = "Hinjewadi",
                FullAddress = "Tower B, TechPark One, Hinjewadi Phase 2, Pune",
                PinCode = "411057",
                CreatedByUserId = admin.Id
            };
            db.Properties.AddRange(prop1, prop2);
            await db.SaveChangesAsync();

            var lead1 = new Lead
            {
                TenantId = tenant.Id,
                CustomerName = "Amit Kulkarni",
                Phone = "+919811223344",
                Email = "amit.kulkarni@gmail.com",
                BudgetMin = 12000000,
                BudgetMax = 15500000,
                PreferredLocation = "Baner / Balewadi",
                InterestedPropertyId = prop1.Id,
                Source = LeadSource.MagicBricks,
                Temperature = LeadTemperature.Hot,
                Status = LeadStatus.SiteVisitScheduled,
                AssignedToUserId = agent.Id,
                DealValue = 14500000
            };

            var lead2 = new Lead
            {
                TenantId = tenant.Id,
                CustomerName = "Sneha Joshi",
                Phone = "+919899887766",
                Email = "sneha.joshi@techcorp.in",
                BudgetMin = 150000,
                BudgetMax = 200000,
                PreferredLocation = "Hinjewadi",
                InterestedPropertyId = prop2.Id,
                Source = LeadSource.Website,
                Temperature = LeadTemperature.Warm,
                Status = LeadStatus.Converted,
                AssignedToUserId = admin.Id,
                DealValue = 185000,
                ConvertedAt = DateTime.UtcNow.AddDays(-3)
            };
            db.Leads.AddRange(lead1, lead2);
            await db.SaveChangesAsync();

            db.FollowUps.Add(new FollowUp
            {
                TenantId = tenant.Id,
                LeadId = lead1.Id,
                AssignedToUserId = agent.Id,
                Type = FollowUpType.Call,
                Status = FollowUpStatus.Pending,
                ScheduledAt = DateTime.UtcNow.AddHours(4),
                Notes = "Confirm Saturday morning site visit timing with Amit."
            });

            db.SiteVisits.Add(new SiteVisit
            {
                TenantId = tenant.Id,
                LeadId = lead1.Id,
                PropertyId = prop1.Id,
                AssignedAgentId = agent.Id,
                ScheduledAt = DateTime.UtcNow.AddDays(1),
                Status = SiteVisitStatus.Scheduled,
                AgentNotes = "Bring floor plan brochure and payment schedule."
            });

            db.ActivityLogs.Add(new ActivityLog
            {
                TenantId = tenant.Id,
                UserId = admin.Id,
                UserName = admin.FullName,
                Action = "Converted",
                EntityType = "Lead",
                EntityId = lead2.Id,
                Description = "Converted Sneha Joshi for Hinjewadi Commercial Office Space."
            });

            await db.SaveChangesAsync();
        }
    }
}
