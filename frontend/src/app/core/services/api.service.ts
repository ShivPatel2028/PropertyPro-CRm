import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ApiResponse, DashboardSummary, FollowUpItem, LeadItem, PagedResult, PropertyItem, SiteVisitItem, SubscriptionPlan, TeamMember } from '../models/crm.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Dashboard
  getDashboardSummary() {
    return this.http.get<ApiResponse<DashboardSummary>>(`${this.base}/dashboard/summary`);
  }

  // Properties
  getProperties(paramsObj: Record<string, any> = {}) {
    const params = this.toParams(paramsObj);
    return this.http.get<ApiResponse<PagedResult<PropertyItem>>>(`${this.base}/properties`, { params });
  }
  createProperty(body: any) {
    return this.http.post<ApiResponse<PropertyItem>>(`${this.base}/properties`, body);
  }
  updateProperty(id: string, body: any) {
    return this.http.put<ApiResponse<PropertyItem>>(`${this.base}/properties/${id}`, body);
  }
  deleteProperty(id: string) {
    return this.http.delete<ApiResponse<string>>(`${this.base}/properties/${id}`);
  }
  uploadPropertyImages(id: string, files: File[]) {
    const form = new FormData();
    files.forEach(f => form.append('files', f));
    return this.http.post<ApiResponse<any>>(`${this.base}/properties/${id}/images`, form);
  }

  // Leads
  getLeads(paramsObj: Record<string, any> = {}) {
    return this.http.get<ApiResponse<PagedResult<LeadItem>>>(`${this.base}/leads`, { params: this.toParams(paramsObj) });
  }
  createLead(body: any) {
    return this.http.post<ApiResponse<LeadItem>>(`${this.base}/leads`, body);
  }
  updateLead(id: string, body: any) {
    return this.http.put<ApiResponse<LeadItem>>(`${this.base}/leads/${id}`, body);
  }
  deleteLead(id: string) {
    return this.http.delete<ApiResponse<string>>(`${this.base}/leads/${id}`);
  }
  getLeadNotes(leadId: string) {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/leads/${leadId}/notes`);
  }
  addLeadNote(leadId: string, content: string) {
    return this.http.post<ApiResponse<any>>(`${this.base}/leads/${leadId}/notes`, { content });
  }

  // Follow-ups
  getFollowUps(status?: number) {
    return this.http.get<ApiResponse<FollowUpItem[]>>(`${this.base}/followups`, { params: this.toParams({ status }) });
  }
  createFollowUp(body: any) {
    return this.http.post<ApiResponse<FollowUpItem>>(`${this.base}/followups`, body);
  }
  updateFollowUpStatus(id: string, status: number, outcome?: string) {
    return this.http.patch<ApiResponse<string>>(`${this.base}/followups/${id}/status`, { status, outcome });
  }

  // Site Visits
  getSiteVisits(status?: number) {
    return this.http.get<ApiResponse<SiteVisitItem[]>>(`${this.base}/sitevisits`, { params: this.toParams({ status }) });
  }
  createSiteVisit(body: any) {
    return this.http.post<ApiResponse<SiteVisitItem>>(`${this.base}/sitevisits`, body);
  }
  updateSiteVisitStatus(id: string, body: any) {
    return this.http.patch<ApiResponse<string>>(`${this.base}/sitevisits/${id}/status`, body);
  }

  // Team
  getTeam() {
    return this.http.get<ApiResponse<TeamMember[]>>(`${this.base}/team`);
  }
  createTeamMember(body: any) {
    return this.http.post<ApiResponse<TeamMember>>(`${this.base}/team`, body);
  }
  updateTeamMember(id: string, body: any) {
    return this.http.put<ApiResponse<string>>(`${this.base}/team/${id}`, body);
  }

  // Reports
  getReportsOverview() {
    return this.http.get<ApiResponse<any>>(`${this.base}/reports/overview`);
  }
  downloadReportPdf() {
    return this.http.get(`${this.base}/reports/export/pdf`, { responseType: 'blob' });
  }
  downloadReportCsv() {
    return this.http.get(`${this.base}/reports/export/csv`, { responseType: 'blob' });
  }

  // Subscriptions
  getPlans() {
    return this.http.get<ApiResponse<SubscriptionPlan[]>>(`${this.base}/subscriptions/plans`);
  }
  getCurrentSubscription() {
    return this.http.get<ApiResponse<any>>(`${this.base}/subscriptions/current`);
  }
  createOrder(planId: string, billingCycle: number) {
    return this.http.post<ApiResponse<any>>(`${this.base}/subscriptions/create-order`, { planId, billingCycle });
  }
  verifyPayment(payload: any) {
    return this.http.post<ApiResponse<string>>(`${this.base}/subscriptions/verify-payment`, payload);
  }
  getPayments() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/subscriptions/payments`);
  }

  // Super Admin
  getSuperAdminAnalytics() {
    return this.http.get<ApiResponse<any>>(`${this.base}/superadmin/analytics`);
  }
  getSuperAdminTenants() {
    return this.http.get<ApiResponse<any[]>>(`${this.base}/superadmin/tenants`);
  }
  getSuperAdminTenant(id: string) {
    return this.http.get<ApiResponse<any>>(`${this.base}/superadmin/tenants/${id}`);
  }
  updateTenantStatus(id: string, status: number) {
    return this.http.patch<ApiResponse<string>>(`${this.base}/superadmin/tenants/${id}/status`, status);
  }

  private toParams(obj: Record<string, any>): HttpParams {
    let params = new HttpParams();
    Object.entries(obj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        params = params.set(k, String(v));
      }
    });
    return params;
  }
}
