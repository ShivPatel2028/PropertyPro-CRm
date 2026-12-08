import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, MatSnackBarModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-slate-50 px-4">
      <div class="w-full max-w-md bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
        <h2 class="text-xl font-bold text-navy-900 text-center">Reset Password</h2>
        <p class="text-xs text-slate-500 text-center mt-1 mb-6">Request a reset code or enter your code to set a new password.</p>

        @if (!codeSent()) {
          <form [formGroup]="requestForm" (ngSubmit)="sendCode()" class="space-y-4">
            <input type="email" formControlName="email" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="Enter your registered email" />
            <button type="submit" [disabled]="requestForm.invalid" class="w-full py-2.5 rounded-lg navy-gradient text-white font-semibold text-sm cursor-pointer">Send Reset Code</button>
          </form>
        } @else {
          <form [formGroup]="resetForm" (ngSubmit)="resetPassword()" class="space-y-4">
            <input type="text" formControlName="token" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="8-character Reset Code" />
            <input type="password" formControlName="newPassword" class="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm" placeholder="New Password" />
            <button type="submit" [disabled]="resetForm.invalid" class="w-full py-2.5 rounded-lg navy-gradient text-white font-semibold text-sm cursor-pointer">Update Password</button>
          </form>
        }

        <div class="mt-6 text-center text-xs">
          <a routerLink="/auth/login" class="text-navy-700 font-semibold hover:underline">Back to Login</a>
        </div>
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  codeSent = signal(false);
  requestForm;
  resetForm;

  constructor(private fb: FormBuilder, private auth: AuthService, private snack: MatSnackBar) {
    this.requestForm = this.fb.group({ email: ['', [Validators.required, Validators.email]] });
    this.resetForm = this.fb.group({ token: ['', Validators.required], newPassword: ['', [Validators.required, Validators.minLength(6)]] });
  }

  sendCode() {
    this.auth.forgotPassword(this.requestForm.value.email!).subscribe({
      next: () => {
        this.codeSent.set(true);
        this.snack.open('Reset code sent if email exists.', 'OK', { duration: 3000 });
      }
    });
  }

  resetPassword() {
    this.auth.resetPassword(this.requestForm.value.email!, this.resetForm.value.token!, this.resetForm.value.newPassword!).subscribe({
      next: () => this.snack.open('Password updated! You can now sign in.', 'OK', { duration: 3500 }),
      error: err => this.snack.open(err?.error?.message || 'Reset failed', 'Close', { duration: 3500 })
    });
  }
}
