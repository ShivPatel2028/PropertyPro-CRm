import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { SubscriptionPlan } from '../../core/models/crm.models';

@Component({
  selector: 'app-subscriptions',
  standalone: true,
  imports: [CommonModule, MatSnackBarModule],
  template: `
    <div class="space-y-6">
      <div>
        <h2 class="text-2xl font-bold text-navy-900">Subscription & Billing</h2>
        <p class="text-sm text-slate-500">Manage your plan, usage limits & payment gateway checkout</p>
      </div>

      @if (paymentBanner(); as banner) {
        <div [class]="'p-4 rounded-xl border text-sm font-medium ' + (banner.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-amber-50 border-amber-200 text-amber-800')">
          {{ banner.text }}
        </div>
      }

      @if (current(); as c) {
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div class="text-xs font-semibold uppercase text-navy-600">Current Plan</div>
              <div class="text-2xl font-bold text-navy-900">{{ c.plan.name }}</div>
              <div class="text-xs text-slate-500 mt-1">Valid until {{ c.subscriptionEndsAt | date:'dd MMM yyyy' }}</div>
            </div>
            <div class="flex gap-2">
              <button (click)="billingCycle.set(0)" [class]="'px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ' + (billingCycle() === 0 ? 'navy-gradient text-white' : 'bg-slate-100 text-slate-700')">Monthly</button>
              <button (click)="billingCycle.set(1)" [class]="'px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ' + (billingCycle() === 1 ? 'navy-gradient text-white' : 'bg-slate-100 text-slate-700')">Yearly (Save ~17%)</button>
            </div>
          </div>

          <div class="grid sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100 text-sm">
            <div>
              <div class="text-xs text-slate-500">Team Members</div>
              <div class="font-bold text-navy-900">{{ c.currentUsersCount }} / {{ c.plan.maxUsers }}</div>
            </div>
            <div>
              <div class="text-xs text-slate-500">Properties</div>
              <div class="font-bold text-navy-900">{{ c.currentPropertiesCount }} / {{ c.plan.maxProperties }}</div>
            </div>
            <div>
              <div class="text-xs text-slate-500">Leads</div>
              <div class="font-bold text-navy-900">{{ c.currentLeadsCount }} / {{ c.plan.maxLeads }}</div>
            </div>
          </div>
        </div>
      }

      <div class="grid md:grid-cols-3 gap-5">
        @for (p of plans(); track p.id) {
          @if (p.monthlyPriceInr > 0) {
            <div class="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h3 class="font-bold text-navy-900 text-lg">{{ p.name }}</h3>
                <div class="mt-2 text-2xl font-extrabold text-navy-900">
                  ₹{{ (billingCycle() === 1 ? p.yearlyPriceInr : p.monthlyPriceInr) | number:'1.0-0' }}
                  <span class="text-xs font-normal text-slate-500">/{{ billingCycle() === 1 ? 'yr' : 'mo' }}</span>
                </div>
                <p class="text-xs text-slate-500 mt-2">{{ p.description }}</p>
                <ul class="mt-4 space-y-1.5 text-xs text-slate-700">
                  <li>• {{ p.maxUsers }} Users</li>
                  <li>• {{ p.maxProperties }} Properties</li>
                  <li>• {{ p.maxLeads }} Leads</li>
                </ul>
              </div>
              <button (click)="upgrade(p)" [disabled]="redirecting()" class="mt-6 w-full py-2.5 rounded-lg navy-gradient text-white text-sm font-semibold cursor-pointer disabled:opacity-60">
                {{ redirecting() ? 'Redirecting to Gateway...' : 'Pay & Upgrade' }}
              </button>
            </div>
          }
        }
      </div>

      <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div class="px-5 py-4 border-b border-slate-200 font-bold text-navy-900">Payment History</div>
        <table class="w-full text-sm text-left">
          <thead class="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th class="px-4 py-3">Date</th>
              <th class="px-4 py-3">Plan</th>
              <th class="px-4 py-3">Amount</th>
              <th class="px-4 py-3">Order ID</th>
              <th class="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (tx of payments(); track tx.id) {
              <tr>
                <td class="px-4 py-3">{{ tx.createdAt | date:'dd MMM yyyy' }}</td>
                <td class="px-4 py-3 font-medium">{{ tx.planName }}</td>
                <td class="px-4 py-3">₹{{ tx.amountInr | number:'1.0-0' }}</td>
                <td class="px-4 py-3 text-xs font-mono">{{ tx.razorpayOrderId }}</td>
                <td class="px-4 py-3">
                  <span [class]="'px-2 py-0.5 rounded-full text-xs font-semibold ' + (tx.status === 1 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700')">
                    {{ tx.status === 1 ? 'Paid' : 'Pending' }}
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `
})
export class SubscriptionsComponent implements OnInit {
  current = signal<any>(null);
  plans = signal<SubscriptionPlan[]>([]);
  payments = signal<any[]>([]);
  billingCycle = signal<number>(0);
  redirecting = signal(false);
  paymentBanner = signal<{ type: string; text: string } | null>(null);

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router, private snack: MatSnackBar) {}

  ngOnInit() {
    const status = this.route.snapshot.queryParamMap.get('payment');
    const plan = this.route.snapshot.queryParamMap.get('plan');
    if (status === 'success') {
      this.paymentBanner.set({ type: 'success', text: `Payment successful! Your ${plan || 'new'} subscription is now active.` });
    } else if (status === 'cancelled') {
      this.paymentBanner.set({ type: 'warn', text: 'Payment was cancelled. Your existing plan remains active.' });
    }
    this.load();
  }

  load() {
    this.api.getCurrentSubscription().subscribe(r => { if (r.success) this.current.set(r.data); });
    this.api.getPlans().subscribe(r => { if (r.success) this.plans.set(r.data); });
    this.api.getPayments().subscribe(r => { if (r.success) this.payments.set(r.data); });
  }

  upgrade(plan: SubscriptionPlan) {
    this.redirecting.set(true);
    this.api.createOrder(plan.id, this.billingCycle()).subscribe({
      next: res => {
        this.redirecting.set(false);
        const order = res.data;
        if (!order.isTestMode && (window as any).Razorpay) {
          const rzp = new (window as any).Razorpay({
            key: order.keyId,
            amount: order.amountInr * 100,
            currency: 'INR',
            name: 'PropertyPro CRM',
            description: `${plan.name} Plan`,
            order_id: order.orderId,
            handler: (response: any) => {
              this.api.verifyPayment({
                transactionId: order.transactionId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              }).subscribe(() => {
                this.snack.open(`Upgraded to ${plan.name}!`, 'OK', { duration: 3000 });
                this.load();
              });
            }
          });
          rzp.open();
        } else {
          this.router.navigate(['/payment-gateway'], {
            queryParams: {
              txId: order.transactionId,
              orderId: order.orderId,
              amount: order.amountInr,
              plan: plan.name
            }
          });
        }
      },
      error: err => {
        this.redirecting.set(false);
        this.snack.open(err?.error?.message || 'Could not initiate payment', 'Close', { duration: 3500 });
      }
    });
  }
}
