import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { ApiResponse, AuthResponse, UserProfile, UserRole } from '../models/crm.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly _user = signal<UserProfile | null>(this.loadStoredUser());

  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => !!this._user() && !!this.getAccessToken());
  readonly isSuperAdmin = computed(() => this._user()?.role === UserRole.SuperAdmin);
  readonly isCompanyAdmin = computed(() => this._user()?.role === UserRole.CompanyAdmin);

  constructor(private http: HttpClient, private router: Router) {}

  login(email: string, password: string) {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap(res => {
        if (res.success && res.data) this.storeSession(res.data);
      })
    );
  }

  registerCompany(payload: any) {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register-company`, payload).pipe(
      tap(res => {
        if (res.success && res.data) this.storeSession(res.data);
      })
    );
  }

  forgotPassword(email: string) {
    return this.http.post<ApiResponse<string>>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(email: string, token: string, newPassword: string) {
    return this.http.post<ApiResponse<string>>(`${this.apiUrl}/reset-password`, { email, token, newPassword });
  }

  refreshToken() {
    const refreshToken = localStorage.getItem('pp_refresh_token');
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/refresh`, { refreshToken }).pipe(
      tap(res => {
        if (res.success && res.data) this.storeSession(res.data);
      })
    );
  }

  refreshProfile() {
    return this.http.get<ApiResponse<UserProfile>>(`${this.apiUrl}/me`).pipe(
      tap(res => {
        if (res.success && res.data) {
          localStorage.setItem('pp_user', JSON.stringify(res.data));
          this._user.set(res.data);
        }
      })
    );
  }

  logout() {
    localStorage.removeItem('pp_access_token');
    localStorage.removeItem('pp_refresh_token');
    localStorage.removeItem('pp_user');
    this._user.set(null);
    this.router.navigate(['/auth/login']);
  }

  getAccessToken(): string | null {
    return localStorage.getItem('pp_access_token');
  }

  private storeSession(auth: AuthResponse) {
    localStorage.setItem('pp_access_token', auth.accessToken);
    localStorage.setItem('pp_refresh_token', auth.refreshToken);
    localStorage.setItem('pp_user', JSON.stringify(auth.user));
    this._user.set(auth.user);
  }

  private loadStoredUser(): UserProfile | null {
    try {
      const raw = localStorage.getItem('pp_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
