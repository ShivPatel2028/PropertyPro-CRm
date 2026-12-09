import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserRole } from '../models/crm.models';

const STORE_KEY = 'pp_crm_db_v3';
const FRESH_START_FLAG = 'pp_fresh_start_v3';

export function resetBrowserToFirstUse() {
  if (localStorage.getItem(FRESH_START_FLAG)) return;
  localStorage.removeItem('pp_vercel_demo_db');
  localStorage.removeItem('pp_crm_db_v2');
  localStorage.removeItem('pp_access_token');
  localStorage.removeItem('pp_refresh_token');
  localStorage.removeItem('pp_user');
  localStorage.setItem(FRESH_START_FLAG, '1');
}

function emptyWorkspace() {
  return {
    properties: [] as any[],
    leads: [] as any[],
    followUps: [] as any[],
    siteVisits: [] as any[],
    team: [] as any[],
    payments: [] as any[],
    activities: [] as any[],
    currentPlanCode: 'TRIAL',
    tenantStatus: 0
  };
}

function headAccount() {
  return {
    id: 'sa-head',
    tenantId: null,
    email: 'superadmin@propertyprocrm.in',
    password: 'Admin@123',
    fullName: 'Platform Head',
    phone: '',
    role: UserRole.SuperAdmin,
    isActive: true
  };
}

function getDb() {
  resetBrowserToFirstUse();
  const raw = localStorage.getItem(STORE_KEY);
  let db: any;
  if (raw) {
    db = JSON.parse(raw);
  } else {
    db = {
      plans: [
        { id: 'plan-trial', name: 'Free Trial', code: 'TRIAL', description: '14-day free trial', monthlyPriceInr: 0, yearlyPriceInr: 0, maxUsers: 3, maxProperties: 25, maxLeads: 100, hasWhatsAppIntegration: false, hasAdvancedReports: false, isActive: true },
        { id: 'plan-starter', name: 'Starter', code: 'STARTER', description: 'For independent agents', monthlyPriceInr: 999, yearlyPriceInr: 9990, maxUsers: 5, maxProperties: 100, maxLeads: 1000, hasWhatsAppIntegration: false, hasAdvancedReports: true, isActive: true },
        { id: 'plan-pro', name: 'Professional', code: 'PROFESSIONAL', description: 'For growing agencies', monthlyPriceInr: 2499, yearlyPriceInr: 24990, maxUsers: 20, maxProperties: 500, maxLeads: 10000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true },
        { id: 'plan-biz', name: 'Business', code: 'BUSINESS', description: 'For builders & developers', monthlyPriceInr: 4999, yearlyPriceInr: 49990, maxUsers: 100, maxProperties: 5000, maxLeads: 100000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true }
      ],
      accounts: [] as any[],
      tenants: [] as any[]
    };
  }
  if (!db.accounts?.some((a: any) => a.role === UserRole.SuperAdmin || a.email === 'superadmin@propertyprocrm.in')) {
    db.accounts = db.accounts || [];
    db.accounts.push(headAccount());
  }
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
  return db;
}

function saveDb(db: any) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function ok(data: any, message = 'Success') {
  return of(new HttpResponse({ status: 200, body: { success: true, message, data } }));
}

function fail(message: string, status = 401) {
  return throwError(() => new HttpErrorResponse({
    status,
    statusText: 'Error',
    error: { success: false, message }
  }));
}

function sessionUser(): any {
  try {
    const raw = localStorage.getItem('pp_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function currentTenant(db: any) {
  const u = sessionUser();
  if (!u?.tenantId) return null;
  return db.tenants.find((t: any) => t.id === u.tenantId) || null;
}

function sessionName() {
  return sessionUser()?.fullName || 'User';
}

function monthStats(leads: any[]) {
  const now = new Date();
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const inMonth = leads.filter((l: any) => {
      const c = new Date(l.createdAt);
      return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth();
    });
    const converted = inMonth.filter((l: any) => l.status === 4);
    return {
      month: d.toLocaleString('en', { month: 'short' }),
      newLeads: inMonth.length,
      convertedLeads: converted.length,
      revenue: converted.reduce((s: number, l: any) => s + (l.dealValue || 0), 0)
    };
  });
}

export const demoFallbackInterceptor: HttpInterceptorFn = (req, next) => {
  resetBrowserToFirstUse();
  // Only intercept when running without a live backend URL (e.g. Vercel standalone deployment)
  if (environment.apiUrl) {
    return next(req);
  }

  const db = getDb();
  const path = req.url.replace(/^\/api/, '');
  const body = req.body as any;
  const tenant = currentTenant(db);
  const planObj = db.plans.find((p: any) => p.code === (tenant?.currentPlanCode || 'TRIAL')) || db.plans[0];

  if (path.endsWith('/auth/login')) {
    const email = (body?.email || '').trim().toLowerCase();
    const account = db.accounts.find((a: any) => a.email === email && a.password === body?.password && a.isActive);
    if (!account) {
      return fail('Invalid email or password.');
    }
    const isHead = account.role === UserRole.SuperAdmin;
    const t = isHead ? null : db.tenants.find((x: any) => x.id === account.tenantId);
    const plan = db.plans.find((p: any) => p.code === (t?.currentPlanCode || 'TRIAL')) || db.plans[0];
    return ok({
      accessToken: 'session_' + account.id,
      refreshToken: 'refresh_' + account.id,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: {
        id: account.id,
        tenantId: account.tenantId,
        companyName: isHead ? null : (t?.companyName || null),
        fullName: account.fullName,
        email: account.email,
        phone: account.phone,
        role: account.role,
        planName: isHead ? 'Platform Head' : plan.name,
        tenantStatus: t?.tenantStatus ?? 0
      }
    });
  }

  if (path.endsWith('/auth/register-company')) {
    const email = (body?.email || '').trim().toLowerCase();
    if (!email || !body?.password || !body?.companyName || !body?.fullName) {
      return fail('Please fill all required fields.', 400);
    }
    if (db.accounts.some((a: any) => a.email === email)) {
      return fail('Email is already registered.', 400);
    }

    const tenantId = 't-' + Date.now();
    const userId = 'u-' + Date.now();
    const workspace = emptyWorkspace();
    const admin = {
      id: userId,
      fullName: body.fullName.trim(),
      email,
      phone: body.phone || '',
      role: UserRole.CompanyAdmin,
      isActive: true,
      assignedLeadsCount: 0,
      convertedLeadsCount: 0,
      scheduledSiteVisitsCount: 0
    };

    db.tenants.push({
      id: tenantId,
      companyName: body.companyName.trim(),
      email,
      phone: body.phone || '',
      city: body.city || '',
      state: body.state || '',
      reraNumber: body.reraNumber || '',
      gstNumber: body.gstNumber || '',
      planName: 'Free Trial',
      usersCount: 1,
      propertiesCount: 0,
      leadsCount: 0,
      status: 0,
      createdAt: new Date().toISOString(),
      subscriptionStartsAt: new Date().toISOString(),
      subscriptionEndsAt: new Date(Date.now() + 86400000 * 14).toISOString(),
      ...workspace,
      team: [admin]
    });
    db.accounts.push({
      id: userId,
      tenantId,
      email,
      password: body.password,
      fullName: admin.fullName,
      phone: admin.phone,
      role: UserRole.CompanyAdmin,
      isActive: true
    });
    saveDb(db);

    return ok({
      accessToken: 'session_' + userId,
      refreshToken: 'refresh_' + userId,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: {
        id: userId,
        tenantId,
        companyName: body.companyName.trim(),
        fullName: admin.fullName,
        email,
        phone: admin.phone,
        role: UserRole.CompanyAdmin,
        planName: 'Free Trial',
        tenantStatus: 0
      }
    }, 'Company registered successfully.');
  }

  if (path.endsWith('/auth/me')) {
    const u = sessionUser() || {};
    return ok({ ...u, planName: planObj.name, tenantStatus: tenant?.tenantStatus ?? u.tenantStatus ?? 0 });
  }

  if (path.endsWith('/dashboard/summary')) {
    const leads = tenant?.leads || [];
    const converted = leads.filter((l: any) => l.status === 4);
    return ok({
      totalProperties: tenant?.properties?.length || 0,
      availableProperties: (tenant?.properties || []).filter((p: any) => p.status === 0).length,
      activeLeads: leads.filter((l: any) => l.status !== 4 && l.status !== 5).length,
      convertedLeads: converted.length,
      pendingFollowUps: (tenant?.followUps || []).filter((f: any) => f.status === 0).length,
      scheduledSiteVisits: (tenant?.siteVisits || []).filter((v: any) => v.status === 0).length,
      totalPipelineValue: leads.reduce((s: number, l: any) => s + (l.dealValue || l.budgetMax || 0), 0),
      convertedRevenue: converted.reduce((s: number, l: any) => s + (l.dealValue || 0), 0),
      monthlyStats: monthStats(leads),
      leadPipeline: [
        { status: 'New', count: leads.filter((l: any) => l.status === 0).length },
        { status: 'Contacted', count: leads.filter((l: any) => l.status === 1).length },
        { status: 'SiteVisitScheduled', count: leads.filter((l: any) => l.status === 2).length },
        { status: 'Negotiation', count: leads.filter((l: any) => l.status === 3).length },
        { status: 'Converted', count: converted.length },
        { status: 'Lost', count: leads.filter((l: any) => l.status === 5).length }
      ],
      recentActivities: tenant?.activities || []
    });
  }

  if (path.endsWith('/subscriptions/plans')) return ok(db.plans);

  if (path.endsWith('/superadmin/analytics')) {
    return ok({
      totalTenants: db.tenants.length,
      activeTenants: db.tenants.filter((t: any) => t.status === 1).length,
      trialTenants: db.tenants.filter((t: any) => t.status === 0).length,
      suspendedTenants: db.tenants.filter((t: any) => t.status === 2).length,
      totalRevenueInr: 0,
      totalUsersAcrossPlatform: db.accounts.filter((a: any) => a.role !== UserRole.SuperAdmin).length,
      totalPropertiesAcrossPlatform: db.tenants.reduce((s: number, t: any) => s + (t.properties?.length || 0), 0),
      totalLeadsAcrossPlatform: db.tenants.reduce((s: number, t: any) => s + (t.leads?.length || 0), 0)
    });
  }
  if (path.endsWith('/superadmin/tenants')) {
    return ok(db.tenants.map((t: any) => ({
      id: t.id,
      companyName: t.companyName,
      email: t.email,
      phone: t.phone,
      city: t.city,
      planName: t.planName,
      usersCount: t.team?.length || 0,
      propertiesCount: t.properties?.length || 0,
      leadsCount: t.leads?.length || 0,
      status: t.status,
      createdAt: t.createdAt,
      subscriptionEndsAt: t.subscriptionEndsAt
    })));
  }

  const tenantDetailMatch = path.match(/\/superadmin\/tenants\/([^/]+)$/);
  if (tenantDetailMatch && req.method === 'GET') {
    const t = db.tenants.find((x: any) => x.id === tenantDetailMatch[1]);
    if (!t) return fail('Company not found.', 404);
    return ok({
      id: t.id,
      companyName: t.companyName,
      email: t.email,
      phone: t.phone,
      city: t.city,
      state: t.state,
      reraNumber: t.reraNumber,
      gstNumber: t.gstNumber,
      status: t.status,
      planName: t.planName,
      subscriptionStartsAt: t.subscriptionStartsAt,
      subscriptionEndsAt: t.subscriptionEndsAt,
      createdAt: t.createdAt,
      team: t.team || [],
      properties: t.properties || [],
      leads: t.leads || [],
      followUps: t.followUps || [],
      siteVisits: t.siteVisits || []
    });
  }

  const statusMatch = path.match(/\/superadmin\/tenants\/([^/]+)\/status$/);
  if (statusMatch && req.method === 'PATCH') {
    const t = db.tenants.find((x: any) => x.id === statusMatch[1]);
    if (!t) return fail('Company not found.', 404);
    t.status = typeof body === 'number' ? body : body?.status;
    t.tenantStatus = t.status;
    saveDb(db);
    return ok(`Tenant status updated to ${t.status}.`);
  }

  if (!tenant) {
    return fail('Please register a company or sign in first.');
  }

  if (path.endsWith('/properties') && req.method === 'GET') {
    return ok({ items: tenant.properties, totalCount: tenant.properties.length, page: 1, pageSize: 50, totalPages: 1 });
  }
  if (path.endsWith('/properties') && req.method === 'POST') {
    const p = { ...body, id: 'prop-' + Date.now(), createdAt: new Date().toISOString(), images: [] };
    tenant.properties.unshift(p);
    tenant.propertiesCount = tenant.properties.length;
    tenant.activities.unshift({ id: 'a-' + Date.now(), userName: sessionName(), action: 'Created', entityType: 'Property', description: `Added property ${p.title}.`, createdAt: new Date().toISOString() });
    saveDb(db);
    return ok(p);
  }
  if (path.includes('/properties/') && req.method === 'DELETE') {
    const id = path.split('/').pop();
    tenant.properties = tenant.properties.filter((p: any) => p.id !== id);
    tenant.propertiesCount = tenant.properties.length;
    saveDb(db);
    return ok('Deleted');
  }

  if (path.endsWith('/leads') && req.method === 'GET') {
    return ok({ items: tenant.leads, totalCount: tenant.leads.length, page: 1, pageSize: 50, totalPages: 1 });
  }
  if (path.endsWith('/leads') && req.method === 'POST') {
    const l = { ...body, id: 'lead-' + Date.now(), assignedToName: sessionName(), createdAt: new Date().toISOString() };
    tenant.leads.unshift(l);
    tenant.leadsCount = tenant.leads.length;
    tenant.activities.unshift({ id: 'a-' + Date.now(), userName: sessionName(), action: 'Created', entityType: 'Lead', description: `Added lead ${l.customerName}.`, createdAt: new Date().toISOString() });
    saveDb(db);
    return ok(l);
  }
  if (path.includes('/leads/') && req.method === 'PUT') {
    const id = path.split('/').pop();
    const idx = tenant.leads.findIndex((x: any) => x.id === id);
    if (idx >= 0) tenant.leads[idx] = { ...tenant.leads[idx], ...body, id };
    saveDb(db);
    return ok(tenant.leads[idx]);
  }
  if (path.includes('/leads/') && req.method === 'DELETE') {
    const id = path.split('/').pop();
    tenant.leads = tenant.leads.filter((l: any) => l.id !== id);
    tenant.leadsCount = tenant.leads.length;
    saveDb(db);
    return ok('Deleted');
  }

  if (path.endsWith('/followups') && req.method === 'GET') return ok(tenant.followUps);
  if (path.endsWith('/followups') && req.method === 'POST') {
    const lead = tenant.leads.find((x: any) => x.id === body.leadId);
    const f = {
      ...body,
      id: 'fu-' + Date.now(),
      leadCustomerName: lead?.customerName || 'Customer',
      leadPhone: lead?.phone || '',
      assignedToName: sessionName(),
      status: 0
    };
    tenant.followUps.unshift(f);
    saveDb(db);
    return ok(f);
  }
  if (path.includes('/followups/') && req.method === 'PATCH') {
    const id = path.split('/')[2];
    const item = tenant.followUps.find((x: any) => x.id === id);
    if (item) item.status = body.status;
    saveDb(db);
    return ok('Updated');
  }

  if (path.endsWith('/sitevisits') && req.method === 'GET') return ok(tenant.siteVisits);
  if (path.endsWith('/sitevisits') && req.method === 'POST') {
    const lead = tenant.leads.find((x: any) => x.id === body.leadId);
    const prop = tenant.properties.find((x: any) => x.id === body.propertyId);
    const v = {
      ...body,
      id: 'sv-' + Date.now(),
      leadCustomerName: lead?.customerName || 'Customer',
      leadPhone: lead?.phone || '',
      propertyTitle: prop?.title || 'Property',
      propertyLocality: prop?.locality || '',
      assignedAgentName: sessionName(),
      status: 0
    };
    tenant.siteVisits.unshift(v);
    saveDb(db);
    return ok(v);
  }
  if (path.includes('/sitevisits/') && req.method === 'PATCH') {
    const id = path.split('/')[2];
    const item = tenant.siteVisits.find((x: any) => x.id === id);
    if (item) { item.status = body.status; item.customerFeedback = body.customerFeedback; }
    saveDb(db);
    return ok('Updated');
  }

  if (path.endsWith('/team') && req.method === 'GET') return ok(tenant.team);
  if (path.endsWith('/team') && req.method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const m = { ...body, email, id: 'u-' + Date.now(), isActive: true, assignedLeadsCount: 0, convertedLeadsCount: 0, scheduledSiteVisitsCount: 0 };
    tenant.team.push(m);
    tenant.usersCount = tenant.team.length;
    db.accounts.push({
      id: m.id,
      tenantId: tenant.id,
      email,
      password: body.password,
      fullName: body.fullName,
      phone: body.phone || '',
      role: body.role,
      isActive: true
    });
    saveDb(db);
    return ok(m);
  }

  if (path.endsWith('/reports/overview')) {
    const leads = tenant.leads || [];
    return ok({
      monthlyLeads: monthStats(leads),
      agentPerformance: (tenant.team || []).map((m: any) => ({
        agentId: m.id,
        agentName: m.fullName,
        totalLeads: m.assignedLeadsCount || 0,
        hotLeads: 0,
        convertedLeads: m.convertedLeadsCount || 0,
        conversionRatePercent: 0,
        totalDealValue: 0
      })),
      propertyBreakdown: (tenant.properties || []).reduce((acc: any[], p: any) => {
        const typeName = ['Apartment', 'Villa', 'Plot', 'Commercial', 'Other'][p.propertyType] || 'Other';
        let row = acc.find(x => x.propertyType === typeName);
        if (!row) {
          row = { propertyType: typeName, totalCount: 0, availableCount: 0, soldOrRentedCount: 0, averagePrice: 0, priceSum: 0 };
          acc.push(row);
        }
        row.totalCount++;
        row.priceSum += p.price || 0;
        if (p.status === 0) row.availableCount++;
        else row.soldOrRentedCount++;
        row.averagePrice = row.totalCount ? row.priceSum / row.totalCount : 0;
        return acc;
      }, [])
    });
  }

  if (path.endsWith('/subscriptions/current')) {
    return ok({
      companyName: tenant.companyName,
      status: tenant.tenantStatus,
      plan: planObj,
      billingCycle: 0,
      subscriptionStartsAt: new Date().toISOString(),
      subscriptionEndsAt: new Date(Date.now() + 86400000 * 14).toISOString(),
      currentUsersCount: tenant.team.length,
      currentPropertiesCount: tenant.properties.length,
      currentLeadsCount: tenant.leads.length
    });
  }
  if (path.endsWith('/subscriptions/create-order')) {
    const targetPlan = db.plans.find((p: any) => p.id === body.planId) || db.plans[2];
    const amount = body.billingCycle === 1 ? targetPlan.yearlyPriceInr : targetPlan.monthlyPriceInr;
    const tx = { id: 'tx-' + Date.now(), planId: targetPlan.id, planName: targetPlan.name, planCode: targetPlan.code, amountInr: amount, billingCycle: body.billingCycle, status: 0, razorpayOrderId: 'order_' + Date.now().toString().slice(-8), createdAt: new Date().toISOString() };
    tenant.payments.unshift(tx);
    saveDb(db);
    return ok({ transactionId: tx.id, orderId: tx.razorpayOrderId, amountInr: amount, currency: 'INR', keyId: 'rzp_test_key', isTestMode: true });
  }
  if (path.endsWith('/subscriptions/verify-payment')) {
    const tx = tenant.payments.find((p: any) => p.id === body.transactionId);
    if (tx) {
      tx.status = 1;
      tenant.currentPlanCode = tx.planCode;
      tenant.planName = tx.planName;
      tenant.tenantStatus = 1;
      tenant.status = 1;
      saveDb(db);
    }
    return ok('Subscription activated successfully!');
  }
  if (path.endsWith('/subscriptions/payments')) return ok(tenant.payments);

  return ok({});
};
