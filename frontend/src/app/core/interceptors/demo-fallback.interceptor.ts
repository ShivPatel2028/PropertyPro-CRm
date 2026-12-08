import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UserRole } from '../models/crm.models';

const STORE_KEY = 'pp_vercel_demo_db';

function getDb() {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) return JSON.parse(raw);

  const initial = {
    plans: [
      { id: 'plan-trial', name: 'Free Trial', code: 'TRIAL', description: '14-day free trial', monthlyPriceInr: 0, yearlyPriceInr: 0, maxUsers: 3, maxProperties: 25, maxLeads: 100, hasWhatsAppIntegration: false, hasAdvancedReports: false, isActive: true },
      { id: 'plan-starter', name: 'Starter', code: 'STARTER', description: 'For independent agents', monthlyPriceInr: 999, yearlyPriceInr: 9990, maxUsers: 5, maxProperties: 100, maxLeads: 1000, hasWhatsAppIntegration: false, hasAdvancedReports: true, isActive: true },
      { id: 'plan-pro', name: 'Professional', code: 'PROFESSIONAL', description: 'For growing agencies', monthlyPriceInr: 2499, yearlyPriceInr: 24990, maxUsers: 20, maxProperties: 500, maxLeads: 10000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true },
      { id: 'plan-biz', name: 'Business', code: 'BUSINESS', description: 'For builders & developers', monthlyPriceInr: 4999, yearlyPriceInr: 49990, maxUsers: 100, maxProperties: 5000, maxLeads: 100000, hasWhatsAppIntegration: true, hasAdvancedReports: true, isActive: true }
    ],
    currentPlanCode: 'TRIAL',
    tenantStatus: 0,
    properties: [
      { id: 'prop-1', title: '3 BHK Luxury Apartment in Baner', description: 'East-facing 3 BHK flat with modular kitchen, 2 car parks & clubhouse.', propertyType: 0, listingType: 0, status: 0, price: 14500000, areaSqFt: 1650, city: 'Pune', locality: 'Baner', fullAddress: 'Plot 14, High Street, Baner, Pune', reraId: 'P52100045678', createdAt: new Date().toISOString(), images: [] },
      { id: 'prop-2', title: 'Commercial IT Office in Hinjewadi', description: 'Grade-A furnished office space ready for immediate lease.', propertyType: 3, listingType: 1, status: 0, price: 185000, areaSqFt: 2400, city: 'Pune', locality: 'Hinjewadi', fullAddress: 'Tower B, TechPark One, Hinjewadi, Pune', createdAt: new Date().toISOString(), images: [] }
    ],
    leads: [
      { id: 'lead-1', customerName: 'Amit Kulkarni', phone: '+91 9811223344', email: 'amit@gmail.com', budgetMax: 15500000, source: 1, temperature: 0, status: 2, assignedToName: 'Priya Deshmukh', dealValue: 14500000, createdAt: new Date().toISOString() },
      { id: 'lead-2', customerName: 'Sneha Joshi', phone: '+91 9899887766', email: 'sneha@techcorp.in', budgetMax: 200000, source: 0, temperature: 1, status: 4, assignedToName: 'Rajesh Sharma', dealValue: 185000, createdAt: new Date().toISOString() }
    ],
    followUps: [
      { id: 'fu-1', leadId: 'lead-1', leadCustomerName: 'Amit Kulkarni', leadPhone: '+91 9811223344', assignedToName: 'Priya Deshmukh', type: 0, status: 0, scheduledAt: new Date(Date.now() + 3600000 * 4).toISOString(), notes: 'Confirm Saturday morning site visit timing.' }
    ],
    siteVisits: [
      { id: 'sv-1', leadId: 'lead-1', leadCustomerName: 'Amit Kulkarni', leadPhone: '+91 9811223344', propertyId: 'prop-1', propertyTitle: '3 BHK Luxury Apartment in Baner', propertyLocality: 'Baner', assignedAgentName: 'Priya Deshmukh', scheduledAt: new Date(Date.now() + 86400000).toISOString(), status: 0 }
    ],
    team: [
      { id: 'u-1', fullName: 'Rajesh Sharma', email: 'admin@shreeganeshrealty.in', phone: '+91 9820012345', role: UserRole.CompanyAdmin, isActive: true, assignedLeadsCount: 1, convertedLeadsCount: 1, scheduledSiteVisitsCount: 0 },
      { id: 'u-2', fullName: 'Priya Deshmukh', email: 'priya@shreeganeshrealty.in', phone: '+91 9820054321', role: UserRole.Agent, isActive: true, assignedLeadsCount: 1, convertedLeadsCount: 0, scheduledSiteVisitsCount: 1 }
    ],
    payments: [],
    tenants: [
      { id: 't-1', companyName: 'Shree Ganesh Realty & Developers', email: 'admin@shreeganeshrealty.in', city: 'Pune', planName: 'Professional', usersCount: 2, propertiesCount: 2, leadsCount: 2, status: 1 }
    ]
  };
  localStorage.setItem(STORE_KEY, JSON.stringify(initial));
  return initial;
}

function saveDb(db: any) {
  localStorage.setItem(STORE_KEY, JSON.stringify(db));
}

function ok(data: any, message = 'Success') {
  return of(new HttpResponse({ status: 200, body: { success: true, message, data } }));
}

export const demoFallbackInterceptor: HttpInterceptorFn = (req, next) => {
  // Only intercept when running without a live backend URL (e.g. Vercel standalone deployment)
  if (environment.apiUrl) {
    return next(req);
  }

  const db = getDb();
  const path = req.url.replace(/^\/api/, '');
  const body = req.body as any;
  const planObj = db.plans.find((p: any) => p.code === db.currentPlanCode) || db.plans[0];

  if (path.endsWith('/auth/login')) {
    const isSuper = body?.email?.includes('superadmin');
    const isAgent = body?.email?.includes('priya');
    return ok({
      accessToken: 'demo_jwt_token',
      refreshToken: 'demo_refresh_token',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: {
        id: isSuper ? 'sa-1' : isAgent ? 'u-2' : 'u-1',
        tenantId: isSuper ? null : 't-1',
        companyName: isSuper ? null : 'Shree Ganesh Realty & Developers',
        fullName: isSuper ? 'Platform Super Admin' : isAgent ? 'Priya Deshmukh' : 'Rajesh Sharma',
        email: body?.email || 'admin@shreeganeshrealty.in',
        phone: '+91 9820012345',
        role: isSuper ? UserRole.SuperAdmin : isAgent ? UserRole.Agent : UserRole.CompanyAdmin,
        planName: planObj.name,
        tenantStatus: db.tenantStatus
      }
    });
  }

  if (path.endsWith('/auth/register-company')) {
    return ok({
      accessToken: 'demo_jwt_token',
      refreshToken: 'demo_refresh_token',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
      user: {
        id: 'u-new',
        tenantId: 't-new',
        companyName: body?.companyName || 'My Real Estate Co',
        fullName: body?.fullName || 'Admin',
        email: body?.email,
        phone: body?.phone,
        role: UserRole.CompanyAdmin,
        planName: 'Free Trial',
        tenantStatus: 0
      }
    });
  }

  if (path.endsWith('/auth/me')) {
    const rawUser = localStorage.getItem('pp_user');
    const u = rawUser ? JSON.parse(rawUser) : {};
    return ok({ ...u, planName: planObj.name, tenantStatus: db.tenantStatus });
  }

  if (path.endsWith('/dashboard/summary')) {
    const converted = db.leads.filter((l: any) => l.status === 4);
    return ok({
      totalProperties: db.properties.length,
      availableProperties: db.properties.filter((p: any) => p.status === 0).length,
      activeLeads: db.leads.filter((l: any) => l.status !== 4 && l.status !== 5).length,
      convertedLeads: converted.length,
      pendingFollowUps: db.followUps.filter((f: any) => f.status === 0).length,
      scheduledSiteVisits: db.siteVisits.filter((v: any) => v.status === 0).length,
      totalPipelineValue: db.leads.reduce((s: number, l: any) => s + (l.dealValue || l.budgetMax || 0), 0),
      convertedRevenue: converted.reduce((s: number, l: any) => s + (l.dealValue || 0), 0),
      monthlyStats: [
        { month: 'Jul', newLeads: 1, convertedLeads: 0, revenue: 0 },
        { month: 'Aug', newLeads: 2, convertedLeads: 1, revenue: 9500000 },
        { month: 'Sep', newLeads: 3, convertedLeads: 1, revenue: 12000000 },
        { month: 'Oct', newLeads: 2, convertedLeads: 0, revenue: 0 },
        { month: 'Nov', newLeads: 4, convertedLeads: 2, revenue: 18500000 },
        { month: 'Dec', newLeads: db.leads.length, convertedLeads: converted.length, revenue: 185000 }
      ],
      leadPipeline: [
        { status: 'New', count: db.leads.filter((l: any) => l.status === 0).length },
        { status: 'Contacted', count: db.leads.filter((l: any) => l.status === 1).length },
        { status: 'SiteVisitScheduled', count: db.leads.filter((l: any) => l.status === 2).length },
        { status: 'Negotiation', count: db.leads.filter((l: any) => l.status === 3).length },
        { status: 'Converted', count: converted.length },
        { status: 'Lost', count: db.leads.filter((l: any) => l.status === 5).length }
      ],
      recentActivities: [
        { id: 'a-1', userName: 'Rajesh Sharma', action: 'Converted', entityType: 'Lead', description: 'Converted Sneha Joshi for Hinjewadi Commercial Office Space.', createdAt: new Date().toISOString() }
      ]
    });
  }

  if (path.endsWith('/properties') && req.method === 'GET') {
    return ok({ items: db.properties, totalCount: db.properties.length, page: 1, pageSize: 50, totalPages: 1 });
  }
  if (path.endsWith('/properties') && req.method === 'POST') {
    const p = { ...body, id: 'prop-' + Date.now(), createdAt: new Date().toISOString(), images: [] };
    db.properties.unshift(p);
    saveDb(db);
    return ok(p);
  }
  if (path.includes('/properties/') && req.method === 'DELETE') {
    const id = path.split('/').pop();
    db.properties = db.properties.filter((p: any) => p.id !== id);
    saveDb(db);
    return ok('Deleted');
  }

  if (path.endsWith('/leads') && req.method === 'GET') {
    return ok({ items: db.leads, totalCount: db.leads.length, page: 1, pageSize: 50, totalPages: 1 });
  }
  if (path.endsWith('/leads') && req.method === 'POST') {
    const l = { ...body, id: 'lead-' + Date.now(), assignedToName: 'Rajesh Sharma', createdAt: new Date().toISOString() };
    db.leads.unshift(l);
    saveDb(db);
    return ok(l);
  }

  if (path.endsWith('/followups') && req.method === 'GET') return ok(db.followUps);
  if (path.endsWith('/followups') && req.method === 'POST') {
    const f = { ...body, id: 'fu-' + Date.now(), leadCustomerName: 'Customer', leadPhone: '+91 9800000000', status: 0 };
    db.followUps.unshift(f);
    saveDb(db);
    return ok(f);
  }
  if (path.includes('/followups/') && req.method === 'PATCH') {
    const id = path.split('/')[2];
    const item = db.followUps.find((x: any) => x.id === id);
    if (item) item.status = body.status;
    saveDb(db);
    return ok('Updated');
  }

  if (path.endsWith('/sitevisits') && req.method === 'GET') return ok(db.siteVisits);
  if (path.endsWith('/sitevisits') && req.method === 'POST') {
    const v = { ...body, id: 'sv-' + Date.now(), leadCustomerName: 'Customer', propertyTitle: 'Property', assignedAgentName: 'Agent', status: 0 };
    db.siteVisits.unshift(v);
    saveDb(db);
    return ok(v);
  }
  if (path.includes('/sitevisits/') && req.method === 'PATCH') {
    const id = path.split('/')[2];
    const item = db.siteVisits.find((x: any) => x.id === id);
    if (item) { item.status = body.status; item.customerFeedback = body.customerFeedback; }
    saveDb(db);
    return ok('Updated');
  }

  if (path.endsWith('/team') && req.method === 'GET') return ok(db.team);
  if (path.endsWith('/team') && req.method === 'POST') {
    const m = { ...body, id: 'u-' + Date.now(), isActive: true, assignedLeadsCount: 0, convertedLeadsCount: 0, scheduledSiteVisitsCount: 0 };
    db.team.push(m);
    saveDb(db);
    return ok(m);
  }

  if (path.endsWith('/reports/overview')) {
    return ok({
      monthlyLeads: [],
      agentPerformance: db.team.map((m: any) => ({ agentId: m.id, agentName: m.fullName, totalLeads: m.assignedLeadsCount, hotLeads: 1, convertedLeads: m.convertedLeadsCount, conversionRatePercent: 50, totalDealValue: 14500000 })),
      propertyBreakdown: [{ propertyType: 'Apartment', totalCount: 1, availableCount: 1, soldOrRentedCount: 0, averagePrice: 14500000 }]
    });
  }

  if (path.endsWith('/subscriptions/plans')) return ok(db.plans);
  if (path.endsWith('/subscriptions/current')) {
    return ok({
      companyName: 'Shree Ganesh Realty & Developers',
      status: db.tenantStatus,
      plan: planObj,
      billingCycle: 0,
      subscriptionStartsAt: new Date().toISOString(),
      subscriptionEndsAt: new Date(Date.now() + 86400000 * 30).toISOString(),
      currentUsersCount: db.team.length,
      currentPropertiesCount: db.properties.length,
      currentLeadsCount: db.leads.length
    });
  }
  if (path.endsWith('/subscriptions/create-order')) {
    const targetPlan = db.plans.find((p: any) => p.id === body.planId) || db.plans[2];
    const amount = body.billingCycle === 1 ? targetPlan.yearlyPriceInr : targetPlan.monthlyPriceInr;
    const tx = { id: 'tx-' + Date.now(), planId: targetPlan.id, planName: targetPlan.name, planCode: targetPlan.code, amountInr: amount, billingCycle: body.billingCycle, status: 0, razorpayOrderId: 'order_demo_' + Date.now().toString().slice(-8), createdAt: new Date().toISOString() };
    db.payments.unshift(tx);
    saveDb(db);
    return ok({ transactionId: tx.id, orderId: tx.razorpayOrderId, amountInr: amount, currency: 'INR', keyId: 'rzp_test_demo', isTestMode: true });
  }
  if (path.endsWith('/subscriptions/verify-payment')) {
    const tx = db.payments.find((p: any) => p.id === body.transactionId);
    if (tx) {
      tx.status = 1;
      db.currentPlanCode = tx.planCode;
      db.tenantStatus = 1;
      saveDb(db);
    }
    return ok('Subscription activated successfully!');
  }
  if (path.endsWith('/subscriptions/payments')) return ok(db.payments);

  if (path.endsWith('/superadmin/analytics')) {
    return ok({ totalTenants: db.tenants.length, activeTenants: 1, trialTenants: 0, suspendedTenants: 0, totalRevenueInr: 24990, totalUsersAcrossPlatform: db.team.length, totalPropertiesAcrossPlatform: db.properties.length, totalLeadsAcrossPlatform: db.leads.length });
  }
  if (path.endsWith('/superadmin/tenants')) return ok(db.tenants);

  return ok({});
};
