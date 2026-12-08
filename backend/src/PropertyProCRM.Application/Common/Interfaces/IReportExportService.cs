using PropertyProCRM.Application.DTOs;

namespace PropertyProCRM.Application.Common.Interfaces;

public interface IReportExportService
{
    byte[] ExportReportsToPdf(string companyName, ReportsOverviewDto report);
    byte[] ExportReportsToCsv(ReportsOverviewDto report);
}

public interface IPlanLimitService
{
    Task EnsureCanAddUserAsync(Guid tenantId, CancellationToken ct = default);
    Task EnsureCanAddPropertyAsync(Guid tenantId, CancellationToken ct = default);
    Task EnsureCanAddLeadAsync(Guid tenantId, CancellationToken ct = default);
}
