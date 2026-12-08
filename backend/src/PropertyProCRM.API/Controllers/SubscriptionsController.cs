using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PropertyProCRM.Application.Common.Interfaces;
using PropertyProCRM.Application.Common.Models;
using PropertyProCRM.Application.DTOs;
using PropertyProCRM.Domain.Entities;
using PropertyProCRM.Domain.Enums;

namespace PropertyProCRM.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SubscriptionsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ITenantContext _tenantContext;
    private readonly IRazorpayService _razorpay;
    private readonly IConfiguration _config;

    public SubscriptionsController(IAppDbContext db, ITenantContext tenantContext, IRazorpayService razorpay, IConfiguration config)
    {
        _db = db;
        _tenantContext = tenantContext;
        _razorpay = razorpay;
        _config = config;
    }

    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<ActionResult<ApiResponse<List<SubscriptionPlanDto>>>> GetPlans(CancellationToken ct)
    {
        var plans = await _db.SubscriptionPlans
            .Where(p => p.IsActive)
            .OrderBy(p => p.MonthlyPriceInr)
            .Select(p => new SubscriptionPlanDto(
                p.Id, p.Name, p.Code, p.Description,
                p.MonthlyPriceInr, p.YearlyPriceInr,
                p.MaxUsers, p.MaxProperties, p.MaxLeads,
                p.HasWhatsAppIntegration, p.HasAdvancedReports, p.IsActive
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<List<SubscriptionPlanDto>>.Ok(plans));
    }

    [HttpGet("current")]
    [Authorize(Roles = "CompanyAdmin,Agent")]
    public async Task<ActionResult<ApiResponse<CurrentSubscriptionDto>>> GetCurrent(CancellationToken ct)
    {
        var tenantId = _tenantContext.TenantId ?? throw new UnauthorizedAccessException("Tenant context missing.");
        var tenant = await _db.Tenants
            .Include(t => t.SubscriptionPlan)
            .FirstOrDefaultAsync(t => t.Id == tenantId, ct)
            ?? throw new KeyNotFoundException("Tenant not found.");

        var plan = tenant.SubscriptionPlan!;
        var usersCount = await _db.Users.CountAsync(u => u.TenantId == tenantId, ct);
        var propsCount = await _db.Properties.CountAsync(ct);
        var leadsCount = await _db.Leads.CountAsync(ct);

        return Ok(ApiResponse<CurrentSubscriptionDto>.Ok(new CurrentSubscriptionDto(
            tenant.CompanyName,
            tenant.Status,
            new SubscriptionPlanDto(
                plan.Id, plan.Name, plan.Code, plan.Description,
                plan.MonthlyPriceInr, plan.YearlyPriceInr,
                plan.MaxUsers, plan.MaxProperties, plan.MaxLeads,
                plan.HasWhatsAppIntegration, plan.HasAdvancedReports, plan.IsActive
            ),
            tenant.BillingCycle,
            tenant.SubscriptionStartsAt,
            tenant.SubscriptionEndsAt,
            usersCount,
            propsCount,
            leadsCount
        )));
    }

    [HttpPost("create-order")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<CreateOrderResponse>>> CreateOrder(CreateOrderRequest req, CancellationToken ct)
    {
        var tenantId = _tenantContext.TenantId ?? throw new UnauthorizedAccessException("Tenant context missing.");
        var plan = await _db.SubscriptionPlans.FirstOrDefaultAsync(p => p.Id == req.PlanId && p.IsActive, ct)
            ?? throw new KeyNotFoundException("Plan not found.");

        var amount = req.BillingCycle == BillingCycle.Yearly ? plan.YearlyPriceInr : plan.MonthlyPriceInr;
        var receipt = $"rcpt_{tenantId.ToString("N")[..8]}_{DateTime.UtcNow:yyyyMMddHHmmss}";
        var (orderId, isTestMode) = await _razorpay.CreateOrderAsync(amount, receipt, ct);

        var tx = new PaymentTransaction
        {
            TenantId = tenantId,
            SubscriptionPlanId = plan.Id,
            AmountInr = amount,
            BillingCycle = req.BillingCycle,
            Status = PaymentStatus.Pending,
            RazorpayOrderId = orderId
        };
        _db.PaymentTransactions.Add(tx);
        await _db.SaveChangesAsync(ct);

        return Ok(ApiResponse<CreateOrderResponse>.Ok(new CreateOrderResponse(
            tx.Id,
            orderId,
            amount,
            "INR",
            _config["Razorpay:KeyId"] ?? "rzp_test_demo_key",
            isTestMode
        )));
    }

    [HttpPost("verify-payment")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<string>>> VerifyPayment(VerifyPaymentRequest req, CancellationToken ct)
    {
        var tenantId = _tenantContext.TenantId ?? throw new UnauthorizedAccessException("Tenant context missing.");
        var tx = await _db.PaymentTransactions.FirstOrDefaultAsync(t => t.Id == req.TransactionId && t.TenantId == tenantId, ct)
            ?? throw new KeyNotFoundException("Transaction not found.");

        if (!_razorpay.VerifyPaymentSignature(req.RazorpayOrderId, req.RazorpayPaymentId, req.RazorpaySignature))
        {
            tx.Status = PaymentStatus.Failed;
            await _db.SaveChangesAsync(ct);
            return BadRequest(ApiResponse<string>.Fail("Payment signature verification failed."));
        }

        tx.Status = PaymentStatus.Paid;
        tx.RazorpayPaymentId = req.RazorpayPaymentId;
        tx.RazorpaySignature = req.RazorpaySignature;
        tx.PaidAt = DateTime.UtcNow;

        var tenant = await _db.Tenants.FirstAsync(t => t.Id == tenantId, ct);
        tenant.SubscriptionPlanId = tx.SubscriptionPlanId;
        tenant.BillingCycle = tx.BillingCycle;
        tenant.Status = TenantStatus.Active;
        tenant.SubscriptionStartsAt = DateTime.UtcNow;
        tenant.SubscriptionEndsAt = tx.BillingCycle == BillingCycle.Yearly
            ? DateTime.UtcNow.AddYears(1)
            : DateTime.UtcNow.AddMonths(1);

        await _db.SaveChangesAsync(ct);
        return Ok(ApiResponse<string>.Ok("Subscription activated successfully!"));
    }

    [HttpGet("payments")]
    [Authorize(Roles = "CompanyAdmin")]
    public async Task<ActionResult<ApiResponse<List<PaymentHistoryDto>>>> GetPayments(CancellationToken ct)
    {
        var tenantId = _tenantContext.TenantId ?? throw new UnauthorizedAccessException("Tenant context missing.");
        var list = await _db.PaymentTransactions
            .Include(p => p.SubscriptionPlan)
            .Where(p => p.TenantId == tenantId)
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new PaymentHistoryDto(
                p.Id,
                p.SubscriptionPlan != null ? p.SubscriptionPlan.Name : "",
                p.AmountInr,
                p.BillingCycle,
                p.Status,
                p.RazorpayOrderId,
                p.RazorpayPaymentId,
                p.CreatedAt,
                p.PaidAt
            ))
            .ToListAsync(ct);

        return Ok(ApiResponse<List<PaymentHistoryDto>>.Ok(list));
    }
}
