export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export enum UserRole {
  SuperAdmin = 0,
  CompanyAdmin = 1,
  Agent = 2
}

export enum TenantStatus {
  Trial = 0,
  Active = 1,
  Suspended = 2,
  Expired = 3
}

export enum PropertyType {
  Apartment = 0,
  Villa = 1,
  Plot = 2,
  Commercial = 3,
  Penthouse = 4,
  BuilderFloor = 5,
  Farmhouse = 6
}

export enum PropertyListingType {
  Sale = 0,
  Rent = 1
}

export enum PropertyStatus {
  Available = 0,
  Reserved = 1,
  Sold = 2,
  Rented = 3,
  Inactive = 4
}

export enum LeadTemperature {
  Hot = 0,
  Warm = 1,
  Cold = 2
}

export enum LeadStatus {
  New = 0,
  Contacted = 1,
  SiteVisitScheduled = 2,
  Negotiation = 3,
  Converted = 4,
  Lost = 5
}

export enum LeadSource {
  Website = 0,
  MagicBricks = 1,
  NinetyNineAcres = 2,
  HousingCom = 3,
  Referral = 4,
  WalkIn = 5,
  WhatsApp = 6,
  SocialMedia = 7,
  Other = 8
}

export enum FollowUpStatus {
  Pending = 0,
  Completed = 1,
  Missed = 2,
  Cancelled = 3
}

export enum FollowUpType {
  Call = 0,
  WhatsApp = 1,
  Email = 2,
  Meeting = 3
}

export enum SiteVisitStatus {
  Scheduled = 0,
  Completed = 1,
  Cancelled = 2,
  NoShow = 3,
  Rescheduled = 4
}

export interface UserProfile {
  id: string;
  tenantId?: string;
  companyName?: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  planName?: string;
  tenantStatus?: TenantStatus;
  subscriptionEndsAt?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserProfile;
}

export interface DashboardSummary {
  totalProperties: number;
  availableProperties: number;
  activeLeads: number;
  convertedLeads: number;
  pendingFollowUps: number;
  scheduledSiteVisits: number;
  totalPipelineValue: number;
  convertedRevenue: number;
  monthlyStats: { month: string; newLeads: number; convertedLeads: number; revenue: number }[];
  leadPipeline: { status: string; count: number }[];
  recentActivities: { id: string; userName: string; action: string; entityType: string; description: string; createdAt: string }[];
}

export interface PropertyImage {
  id: string;
  imageUrl: string;
  fileName: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface PropertyItem {
  id: string;
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: PropertyListingType;
  status: PropertyStatus;
  price: number;
  areaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  facing?: string;
  reraId?: string;
  city: string;
  locality: string;
  fullAddress: string;
  pinCode?: string;
  createdAt: string;
  images: PropertyImage[];
}

export interface LeadItem {
  id: string;
  customerName: string;
  phone: string;
  email?: string;
  budgetMin?: number;
  budgetMax?: number;
  preferredLocation?: string;
  interestedPropertyId?: string;
  interestedPropertyTitle?: string;
  source: LeadSource;
  temperature: LeadTemperature;
  status: LeadStatus;
  assignedToUserId?: string;
  assignedToName?: string;
  dealValue?: number;
  convertedAt?: string;
  createdAt: string;
}

export interface FollowUpItem {
  id: string;
  leadId: string;
  leadCustomerName: string;
  leadPhone: string;
  assignedToUserId: string;
  assignedToName: string;
  type: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string;
  completedAt?: string;
  notes: string;
  outcome?: string;
}

export interface SiteVisitItem {
  id: string;
  leadId: string;
  leadCustomerName: string;
  leadPhone: string;
  propertyId: string;
  propertyTitle: string;
  propertyLocality: string;
  assignedAgentId: string;
  assignedAgentName: string;
  scheduledAt: string;
  status: SiteVisitStatus;
  customerFeedback?: string;
  agentNotes?: string;
  rating?: number;
}

export interface TeamMember {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: string;
  assignedLeadsCount: number;
  convertedLeadsCount: number;
  scheduledSiteVisitsCount: number;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  code: string;
  description: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  maxUsers: number;
  maxProperties: number;
  maxLeads: number;
  hasWhatsAppIntegration: boolean;
  hasAdvancedReports: boolean;
  isActive: boolean;
}
