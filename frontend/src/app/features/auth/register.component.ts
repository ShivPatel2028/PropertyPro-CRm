import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatSnackBarModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">
      <div class="w-full max-w-xl bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <div class="text-center mb-6">
          <a routerLink="/" class="text-2xl font-extrabold text-navy-900">PropertyPro <span class="text-navy-600">CRM</span></a>
          <p class="text-sm text-slate-500 mt-1">Create your multi-tenant company workspace (14-day Free Trial)</p>
        </div>

        <form [formGroup]="form" (ngSubmit)="submit()" class="grid sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label class="block text-xs font-semibold text-slate-700 mb-1">Company / Agency Name *</label>
            <input formControlName="companyName" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="e.g. Apex Realtors Pvt Ltd" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Admin Full Name *</label>
            <input formControlName="fullName" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="Rajesh Sharma" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Mobile Number *</label>
            <input formControlName="phone" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="+91 9876543210" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
            <input type="email" formControlName="email" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="admin@apexrealtors.in" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
            <input type="password" formControlName="password" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="Min 6 characters" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">City</label>
            <input formControlName="city" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="Mumbai / Pune / Bengaluru" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">RERA Number (Optional)</label>
            <input formControlName="reraNumber" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="MAHARERA-A5..." />
          </div>

          <div class="sm:col-span-2 pt-2">
            <button type="submit" [disabled]="loading() || form.invalid" class="w-full py-3 rounded-lg navy-gradient text-white font-semibold text-sm hover:opacity-95 disabled:opacity-60 cursor-pointer">
              {{ loading() ? 'Creating Workspace...' : 'Create Company Workspace' }}
            </button>
          </div>
        </form>

        <p class="mt-6 text-center text-xs text-slate-600">
          Already registered? <a routerLink="/auth/login" class="font-semibold text-navy-800 hover:underline">Sign In</a>
        </p>
      </div>
    </div>
  `
})
export class RegisterComponent {
  loading = signal(false);
  form;

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router, private route: ActivatedRoute, private snack: MatSnackBar) {
    const planCode = this.route.snapshot.queryParamMap.get('plan') || 'TRIAL';
    this.form = this.fb.group({
      companyName: ['', Validators.required],
      fullName: ['', Validators.required],
      phone: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]],
      city: [''],
      reraNumber: [''],
      planCode: [planCode]
    });
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.auth.registerCompany(this.form.value).subscribe({
      next: () => {
        this.loading.set(false);
        this.snack.open('Workspace created successfully!', 'OK', { duration: 3000 });
        this.router.navigate(['/app/dashboard']);
      },
      error: err => {
        this.loading.set(false);
        this.snack.open(err?.error?.message || 'Registration failed', 'Close', { duration: 3500 });
      }
    });
  }
}
