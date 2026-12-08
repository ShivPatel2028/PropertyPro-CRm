import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/crm.models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatSnackBarModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div class="text-center mb-6">
          <a routerLink="/" class="text-2xl font-extrabold text-navy-900">PropertyPro <span class="text-navy-600">CRM</span></a>
          <p class="text-sm text-slate-500 mt-1">Sign in to your real estate workspace</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input type="email" formControlName="email" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700" placeholder="admin@company.in" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input type="password" formControlName="password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-navy-700" placeholder="••••••••" />
          </div>
          <div class="flex justify-end">
            <a routerLink="/auth/forgot-password" class="text-xs font-medium text-navy-700 hover:underline">Forgot password?</a>
          </div>
          <button type="submit" [disabled]="loading() || form.invalid" class="w-full py-2.5 rounded-lg navy-gradient text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60 cursor-pointer">
            {{ loading() ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <div class="mt-6 p-3.5 rounded-xl bg-navy-50 border border-slate-200 text-xs text-slate-700 space-y-1">
          <div class="font-semibold text-navy-900">Demo Accounts (Click to autofill):</div>
          <button type="button" (click)="fillDemo('admin@shreeganeshrealty.in', 'Demo@123')" class="block text-left text-navy-700 hover:underline cursor-pointer">• Company Admin: admin@shreeganeshrealty.in / Demo@123</button>
          <button type="button" (click)="fillDemo('priya@shreeganeshrealty.in', 'Agent@123')" class="block text-left text-navy-700 hover:underline cursor-pointer">• Sales Agent: priya@shreeganeshrealty.in / Agent@123</button>
          <button type="button" (click)="fillDemo('superadmin@propertyprocrm.in', 'Admin@123')" class="block text-left text-navy-700 hover:underline cursor-pointer">• Super Admin: superadmin@propertyprocrm.in / Admin@123</button>
        </div>

        <p class="mt-6 text-center text-xs text-slate-600">
          New real estate business? <a routerLink="/auth/register" class="font-semibold text-navy-800 hover:underline">Register Company</a>
        </p>
      </div>
    </div>
  `
})
export class LoginComponent {
  loading = signal(false);
  form;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router, private snack: MatSnackBar) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required]
    });
  }

  fillDemo(email: string, password: string) {
    this.form.patchValue({ email, password });
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    const { email, password } = this.form.value;
    this.auth.login(email!, password!).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.data.user.role === UserRole.SuperAdmin) {
          this.router.navigate(['/app/super-admin']);
        } else {
          this.router.navigate(['/app/dashboard']);
        }
      },
      error: err => {
        this.loading.set(false);
        this.snack.open(err?.error?.message || 'Login failed', 'Close', { duration: 3500 });
      }
    });
  }
}
