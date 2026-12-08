using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Configuration;
using PropertyProCRM.Application.Common.Interfaces;

namespace PropertyProCRM.Infrastructure.Services;

public class RazorpayService : IRazorpayService
{
    private readonly IConfiguration _config;
    private readonly HttpClient _httpClient;

    public RazorpayService(IConfiguration config, HttpClient httpClient)
    {
        _config = config;
        _httpClient = httpClient;
    }

    public async Task<(string OrderId, bool IsTestMode)> CreateOrderAsync(decimal amountInr, string receipt, CancellationToken ct = default)
    {
        var keyId = _config["Razorpay:KeyId"];
        var keySecret = _config["Razorpay:KeySecret"];

        if (string.IsNullOrWhiteSpace(keyId) || string.IsNullOrWhiteSpace(keySecret) || keyId.StartsWith("rzp_test_demo"))
        {
            return ($"order_demo_{Guid.NewGuid():N}"[..24], true);
        }

        var authToken = Convert.ToBase64String(Encoding.ASCII.GetBytes($"{keyId}:{keySecret}"));
        _httpClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Basic", authToken);

        var payload = new
        {
            amount = (long)(amountInr * 100), // paise
            currency = "INR",
            receipt
        };

        var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
        var response = await _httpClient.PostAsync("https://api.razorpay.com/v1/orders", content, ct);
        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync(ct);
        using var doc = JsonDocument.Parse(json);
        var orderId = doc.RootElement.GetProperty("id").GetString() ?? throw new InvalidOperationException("Order ID missing");
        return (orderId, false);
    }

    public bool VerifyPaymentSignature(string orderId, string paymentId, string signature)
    {
        var keySecret = _config["Razorpay:KeySecret"];
        if (string.IsNullOrWhiteSpace(keySecret) || orderId.StartsWith("order_demo_"))
        {
            return true;
        }

        var payload = $"{orderId}|{paymentId}";
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(keySecret));
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
        var expected = Convert.ToHexString(hash).ToLowerInvariant();
        return expected == signature.ToLowerInvariant();
    }
}
