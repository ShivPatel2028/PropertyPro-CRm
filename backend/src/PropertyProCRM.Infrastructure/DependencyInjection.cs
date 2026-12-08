using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Infrastructure.Identity;
using PropertyProCRM.Infrastructure.Persistence;
using PropertyProCRM.Infrastructure.Services;

namespace PropertyProCRM.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration,
        string webRootPath)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? "Server=(localdb)\\mssqllocaldb;Database=PropertyProCRM;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";

        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(connectionString, b =>
                b.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName)));

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddHttpContextAccessor();
        services.AddScoped<ITenantContext, HttpTenantContext>();
        services.AddScoped<IJwtService, JwtService>();
        services.AddScoped<IFileStorageService>(_ => new LocalFileStorageService(webRootPath));
        services.AddScoped<IEmailService, EmailService>();
        services.AddScoped<IWhatsAppService, WhatsAppService>();
        services.AddHttpClient<IRazorpayService, RazorpayService>();
        services.AddScoped<IPlanLimitService, PlanLimitService>();
        services.AddScoped<IReportExportService, ReportExportService>();

        return services;
    }
}
