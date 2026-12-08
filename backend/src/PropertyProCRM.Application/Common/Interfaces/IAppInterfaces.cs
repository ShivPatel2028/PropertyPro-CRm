using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.Application.Common.Interfaces;

public interface ITenantContext
{
    Guid? TenantId { get; }
    Guid? UserId { get; }
    string? UserEmail { get; }
    string? UserName { get; }
    UserRole? Role { get; }
    bool IsSuperAdmin { get; }
}

public interface IJwtService
{
    string GenerateAccessToken(Domain.Entities.User user);
    string GenerateRefreshToken();
}

public interface IFileStorageService
{
    Task<string> SaveFileAsync(Stream fileStream, string fileName, string folder, CancellationToken ct = default);
    Task DeleteFileAsync(string relativeUrl, CancellationToken ct = default);
}

public interface IEmailService
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody, CancellationToken ct = default);
}

public interface IWhatsAppService
{
    Task SendMessageAsync(string phoneNumber, string message, CancellationToken ct = default);
}

public interface IRazorpayService
{
    Task<(string OrderId, bool IsTestMode)> CreateOrderAsync(decimal amountInr, string receipt, CancellationToken ct = default);
    bool VerifyPaymentSignature(string orderId, string paymentId, string signature);
}
