using MailKit.Net.Smtp;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using MimeKit;
using PropertyProCRM.Application.Common.Interfaces;

namespace PropertyProCRM.Infrastructure.Services;

public class EmailService : IEmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(IConfiguration config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
    }

    public async Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken ct = default)
    {
        var host = _config["Smtp:Host"];
        if (string.IsNullOrWhiteSpace(host))
        {
            _logger.LogInformation("[DEV EMAIL] To: {Email} | Subject: {Subject}", toEmail, subject);
            return;
        }

        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(_config["Smtp:FromName"] ?? "PropertyPro CRM", _config["Smtp:FromEmail"] ?? "noreply@propertyprocrm.in"));
        message.To.Add(MailboxAddress.Parse(toEmail));
        message.Subject = subject;
        message.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();

        using var client = new SmtpClient();
        var port = int.TryParse(_config["Smtp:Port"], out var p) ? p : 587;
        await client.ConnectAsync(host, port, MailKit.Security.SecureSocketOptions.StartTlsWhenAvailable, ct);
        var user = _config["Smtp:Username"];
        var pass = _config["Smtp:Password"];
        if (!string.IsNullOrWhiteSpace(user))
        {
            await client.AuthenticateAsync(user, pass, ct);
        }
        await client.SendAsync(message, ct);
        await client.DisconnectAsync(true, ct);
    }
}

public class WhatsAppService : IWhatsAppService
{
    private readonly ILogger<WhatsAppService> _logger;

    public WhatsAppService(ILogger<WhatsAppService> logger) => _logger = logger;

    public Task SendMessageAsync(string phoneNumber, string message, CancellationToken ct = default)
    {
        _logger.LogInformation("[WHATSAPP] To: {Phone} | Message: {Message}", phoneNumber, message);
        return Task.CompletedTask;
    }
}
