using System.Globalization;
using System.Text;
using CsvHelper;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Application.DTOs;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace PropertyProCRM.Infrastructure.Services;

public class ReportExportService : IReportExportService
{
    static ReportExportService()
    {
        QuestPDF.Settings.License = LicenseType.Community;
    }

    public byte[] ExportReportsToPdf(string companyName, ReportsOverviewDto report)
    {
        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4);
                page.Margin(30);
                page.DefaultTextStyle(x => x.FontSize(10));

                page.Header().Column(col =>
                {
                    col.Item().Text($"PropertyPro CRM - Business Report").FontSize(18).Bold().FontColor(Colors.Blue.Darken4);
                    col.Item().Text($"Company: {companyName} | Generated: {DateTime.UtcNow:dd MMM yyyy HH:mm} UTC").FontSize(9).FontColor(Colors.Grey.Darken1);
                    col.Item().PaddingTop(6).LineHorizontal(1).LineColor(Colors.Grey.Lighten2);
                });

                page.Content().PaddingVertical(12).Column(col =>
                {
                    col.Spacing(16);

                    col.Item().Text("Agent Performance").FontSize(13).Bold().FontColor(Colors.Blue.Darken3);
                    col.Item().Table(table =>
                    {
                        table.ColumnsDefinition(c =>
                        {
                            c.RelativeColumn(2);
                            c.RelativeColumn();
                            c.RelativeColumn();
                            c.RelativeColumn();
                            c.RelativeColumn();
                        });

                        table.Header(h =>
                        {
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Agent").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Leads").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Converted").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Conv %").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Deal Value (INR)").FontColor(Colors.White).Bold();
                        });

                        foreach (var a in report.AgentPerformance)
                        {
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(a.AgentName);
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(a.TotalLeads.ToString());
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(a.ConvertedLeads.ToString());
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text($"{a.ConversionRatePercent:0.0}%");
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text($"₹{a.TotalDealValue:N0}");
                        }
                    });

                    col.Item().Text("Property Inventory Breakdown").FontSize(13).Bold().FontColor(Colors.Blue.Darken3);
                    col.Item().Table(table =>
                    {
                        table.ColumnsDefinition(c =>
                        {
                            c.RelativeColumn(2);
                            c.RelativeColumn();
                            c.RelativeColumn();
                            c.RelativeColumn();
                            c.RelativeColumn();
                        });

                        table.Header(h =>
                        {
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Type").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Total").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Available").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Closed").FontColor(Colors.White).Bold();
                            h.Cell().Background(Colors.Blue.Darken4).Padding(5).Text("Avg Price (INR)").FontColor(Colors.White).Bold();
                        });

                        foreach (var p in report.PropertyBreakdown)
                        {
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(p.PropertyType);
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(p.TotalCount.ToString());
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(p.AvailableCount.ToString());
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text(p.SoldOrRentedCount.ToString());
                            table.Cell().BorderBottom(1).BorderColor(Colors.Grey.Lighten3).Padding(5).Text($"₹{p.AveragePrice:N0}");
                        }
                    });
                });

                page.Footer().AlignCenter().Text(x =>
                {
                    x.Span("PropertyPro CRM • Page ");
                    x.CurrentPageNumber();
                });
            });
        }).GeneratePdf();
    }

    public byte[] ExportReportsToCsv(ReportsOverviewDto report)
    {
        using var memoryStream = new MemoryStream();
        using var writer = new StreamWriter(memoryStream, Encoding.UTF8);
        using var csv = new CsvWriter(writer, CultureInfo.InvariantCulture);

        csv.WriteRecords(report.AgentPerformance);
        writer.Flush();
        return memoryStream.ToArray();
    }
}
