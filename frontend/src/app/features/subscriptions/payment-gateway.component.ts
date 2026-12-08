import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-payment-gateway',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatSnackBarModule],
  template: `
    <div class="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
        @if (completed()) {
          <!-- Payment Complete & Subscription Active Screen -->
          <div class="p-8 text-center space-y-5">
            <div class="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <mat-icon class="!text-4xl">check_circle</mat-icon>
            </div>
            <div>
              <span class="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold uppercase">
                Subscription Active
              </span>
              <h2 class="text-2xl font-extrabold text-navy-900 mt-3">Payment Complete!</h2>
              <p class="text-sm text-slate-600 mt-1">
                Your <b>{{ planName() }}</b> plan is now active.
              </p>
            </div>

            <div class="bg-slate-50 rounded-xl border border-slate-200 p-4 text-left text-xs space-y-2">
              <div class="flex justify-between">
                <span class="text-slate-500">Amount Paid</span>
                <span class="font-bold text-navy-900">₹{{ amount() | number:'1.0-0' }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Order ID</span>
                <span class="font-mono text-slate-700">{{ orderId() }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Payment ID</span>
                <span class="font-mono text-slate-700">{{ paymentId() }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-slate-500">Status</span>
                <span class="font-bold text-emerald-700">PAID &amp; ACTIVATED</span>
              </div>
            </div>

            <button (click)="goToSubscriptions()"
              class="w-full py-3 rounded-xl navy-gradient text-white font-bold text-sm shadow-md hover:opacity-95 cursor-pointer">
              Continue to CRM Subscription
            </button>
            <p class="text-xs text-slate-400">Redirecting automatically in a moment...</p>
          </div>
        } @else {
          <!-- Gateway Header -->
          <div class="navy-gradient text-white p-6">
            <div class="flex items-center justify-between">
              <div>
                <div class="text-xs uppercase tracking-wider text-sky-300 font-semibold">Secure Payment Gateway</div>
                <div class="text-xl font-bold mt-0.5">PropertyPro Pay (INR)</div>
              </div>
              <mat-icon class="!text-3xl text-sky-300">lock</mat-icon>
            </div>
            <div class="mt-4 pt-4 border-t border-white/15 flex items-baseline justify-between">
              <div class="text-xs text-slate-200">{{ planName() }} Plan • Order {{ orderId() }}</div>
              <div class="text-2xl font-extrabold">₹{{ amount() | number:'1.0-0' }}</div>
            </div>
          </div>

          <!-- Payment Methods -->
          <div class="p-6 space-y-4">
            <div class="text-xs font-semibold uppercase text-slate-500">Select Payment Method</div>

            <div class="space-y-2.5">
              @for (m of methods; track m.id) {
                <button type="button" (click)="selectedMethod.set(m.id)"
                  [class]="'w-full flex items-center justify-between p-3.5 rounded-xl border text-left transition cursor-pointer ' + (selectedMethod() === m.id ? 'border-navy-800 bg-navy-50' : 'border-slate-200 hover:bg-slate-50')">
                  <div class="flex items-center gap-3">
                    <mat-icon class="text-navy-800">{{ m.icon }}</mat-icon>
                    <div>
                      <div class="text-sm font-semibold text-navy-900">{{ m.title }}</div>
                      <div class="text-xs text-slate-500">{{ m.subtitle }}</div>
                    </div>
                  </div>
                  <div [class]="'w-4 h-4 rounded-full border-2 ' + (selectedMethod() === m.id ? 'border-navy-800 bg-navy-800' : 'border-slate-300')"></div>
                </button>
              }
            </div>

            <div class="pt-2 space-y-2.5">
              <button (click)="completePayment()" [disabled]="processing()"
                class="w-full py-3 rounded-xl navy-gradient text-white font-bold text-sm shadow-md hover:opacity-95 disabled:opacity-60 cursor-pointer">
                {{ processing() ? 'Processing Payment...' : 'Pay ₹' + (amount() | number:'1.0-0') + ' Now' }}
              </button>
              <button (click)="cancelPayment()" [disabled]="processing()"
                class="w-full py-2.5 rounded-xl border border-slate-300 text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                Cancel &amp; Return to CRM
              </button>
            </div>

            <div class="text-center text-[11px] text-slate-400">
              256-bit Encrypted • Instant Plan Activation
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class PaymentGatewayComponent implements OnInit {
  transactionId = signal('');
  orderId = signal('');
  paymentId = signal('');
  amount = signal(0);
  planName = signal('Subscription');
  selectedMethod = signal('upi');
  processing = signal(false);
  completed = signal(false);

  methods = [
    { id: 'upi', icon: 'qr_code_2', title: 'UPI / QR (GPay, PhonePe, Paytm)', subtitle: 'Instant zero-fee UPI payment' },
    { id: 'card', icon: 'credit_card', title: 'Credit / Debit Card', subtitle: 'Visa, Mastercard, RuPay' },
    { id: 'netbanking', icon: 'account_balance', title: 'NetBanking', subtitle: 'HDFC, ICICI, SBI, Axis & more' }
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ApiService,
    private auth: AuthService,
    private snack: MatSnackBar
  ) {}

  ngOnInit() {
    const q = this.route.snapshot.queryParamMap;
    this.transactionId.set(q.get('txId') || '');
    this.orderId.set(q.get('orderId') || '');
    this.amount.set(Number(q.get('amount') || 0));
    this.planName.set(q.get('plan') || 'Subscription');

    if (!this.transactionId() || !this.orderId()) {
      this.router.navigate(['/app/subscriptions']);
    }
  }

  completePayment() {
    this.processing.set(true);
    const payId = 'pay_' + this.selectedMethod() + '_' + Date.now();
    this.api.verifyPayment({
      transactionId: this.transactionId(),
      razorpayOrderId: this.orderId(),
      razorpayPaymentId: payId,
      razorpaySignature: 'demo_signature'
    }).subscribe({
      next: () => {
        this.processing.set(false);
        this.paymentId.set(payId);
        this.completed.set(true);
        this.auth.refreshProfile().subscribe();
        setTimeout(() => this.goToSubscriptions(), 3000);
      },
      error: err => {
        this.processing.set(false);
        this.snack.open(err?.error?.message || 'Payment verification failed', 'Close', { duration: 3500 });
      }
    });
  }

  goToSubscriptions() {
    this.router.navigate(['/app/subscriptions'], { queryParams: { payment: 'success', plan: this.planName() } });
  }

  cancelPayment() {
    this.router.navigate(['/app/subscriptions'], { queryParams: { payment: 'cancelled' } });
  }
}
