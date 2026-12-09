import { Routes } from '@angular/router';
import { authGuard, companyWorkspaceGuard, superAdminGuard } from './core/guards/auth.guard';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },
  {
    path: 'auth/login',
    loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'auth/register',
    loadComponent: () => import('./features/auth/register.component').then(m => m.RegisterComponent)
  },
  {
    path: 'auth/forgot-password',
    loadComponent: () => import('./features/auth/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'payment-gateway',
    canActivate: [authGuard],
    loadComponent: () => import('./features/subscriptions/payment-gateway.component').then(m => m.PaymentGatewayComponent)
  },
  {
    path: 'app',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'properties', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/properties/properties.component').then(m => m.PropertiesComponent) },
      { path: 'leads', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/leads/leads.component').then(m => m.LeadsComponent) },
      { path: 'follow-ups', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/follow-ups/follow-ups.component').then(m => m.FollowUpsComponent) },
      { path: 'site-visits', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/site-visits/site-visits.component').then(m => m.SiteVisitsComponent) },
      { path: 'team', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/team/team.component').then(m => m.TeamComponent) },
      { path: 'reports', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/reports/reports.component').then(m => m.ReportsComponent) },
      { path: 'subscriptions', canActivate: [companyWorkspaceGuard], loadComponent: () => import('./features/subscriptions/subscriptions.component').then(m => m.SubscriptionsComponent) },
      {
        path: 'super-admin',
        canActivate: [superAdminGuard],
        loadComponent: () => import('./features/super-admin/super-admin.component').then(m => m.SuperAdminComponent)
      }
    ]
  },
  { path: '**', redirectTo: '' }
];
