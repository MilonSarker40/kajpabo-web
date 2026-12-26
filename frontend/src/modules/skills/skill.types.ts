// ==========================================
// ENUMS
// ==========================================

export type SkillStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PAUSED";

export type ServicePricingType = "HOURLY" | "FIXED" | "NEGOTIABLE";

export type ServiceWorkMode = "REMOTE" | "ONSITE" | "HYBRID";

// Prisma Decimal values can arrive
// as serialized strings.
export type SkillPrice = number | string | null;

// ==========================================
// WORK LOCATION
// ==========================================

export interface WorkLocation {
  district: string;
  location: string;
}

// ==========================================
// PROVIDER
// ==========================================

export interface SkillUser {
  id: string;
  name: string;
  avatarUrl?: string | null;
  email?: string;

  profile?: {
    headline: string | null;
    district: string | null;
    skills: string[];
    portfolioUrl?: string | null;
    availability?: string | null;
  } | null;
}

// ==========================================
// PORTFOLIO
// ==========================================

export interface SkillPortfolioItem {
  id: string;
  serviceId?: string;
  title: string;
  description: string | null;
  projectUrl: string | null;
  imageUrl: string | null;
  createdAt: string;

  // Retained for compatibility
  // with existing components.
  updatedAt?: string;
  sortOrder?: number;
}

// ==========================================
// SKILL SERVICE — NORMALIZED UI MODEL
// ==========================================

export interface SkillService {
  id: string;
  userId: string;

  // ========================================
  // BASIC INFORMATION
  // ========================================

  title: string;
  slug: string;
  category: string;
  description: string;

  // ========================================
  // PROFESSIONAL BACKGROUND
  // ========================================

  skills: string[];
  experience: string[];
  education: string[];
  languages: string[];

  // ========================================
  // PRICING
  // ========================================

  hourlyRate: SkillPrice;
  fixedPrice: SkillPrice;
  currency: string;
  pricingType: ServicePricingType | null;
  isNegotiable: boolean;

  // ========================================
  // WORK LOCATION
  // ========================================

  workMode: ServiceWorkMode | null;

  // Primary location retained for
  // backward compatibility.
  district: string | null;
  location?: string | null;

  // Multiple work locations.
  workLocations: WorkLocation[];

  // ========================================
  // SERVICE DETAILS
  // ========================================

  coverImageUrl: string | null;

  requirements: string[];
  deliverables: string[];
  includedItems?: string[];

  deliveryDays: number | null;
  availability: string | null;

  // ========================================
  // STATUS AND TIMESTAMPS
  // ========================================

  status: SkillStatus;
  rejectionReason: string | null;

  publishedAt: string | null;
  pausedAt: string | null;

  createdAt: string;
  updatedAt: string;

  // ========================================
  // RELATIONS
  // ========================================

  user?: SkillUser;
  portfolioItems?: SkillPortfolioItem[];

  _count?: {
    hireRequests: number;
  };
}

// ==========================================
// RAW BACKEND SKILL SERVICE
// ==========================================

// Prisma JSON fields may contain null,
// arrays, or legacy string values.
//
// Normalize these fields at the API boundary
// before passing them to UI components.

export type RawSkillService = Omit<
  SkillService,
  | "title"
  | "slug"
  | "category"
  | "description"
  | "experience"
  | "education"
  | "languages"
  | "workLocations"
> & {
  // Basic fields may be null in drafts.
  title: string | null;
  slug: string | null;
  category: string | null;
  description: string | null;

  // JSON fields require runtime normalization.
  experience?: unknown;
  education?: unknown;
  workLocations?: unknown;

  // Support nullable or missing API values.
  languages?: string[] | null;
};

// ==========================================
// CREATE SKILL PAYLOAD
// ==========================================

export interface CreateSkillPayload {
  // ========================================
  // BASIC INFORMATION
  // ========================================

  title: string;
  category: string;
  description: string;
  skills: string[];

  // ========================================
  // PROFESSIONAL BACKGROUND
  // ========================================

  experience?: string[];
  education?: string[];
  languages?: string[];

  // ========================================
  // PRICING
  // ========================================

  pricingType: ServicePricingType;

  hourlyRate?: number | null;
  fixedPrice?: number | null;

  currency?: string;
  isNegotiable?: boolean;

  // ========================================
  // WORK LOCATION
  // ========================================

  workMode: ServiceWorkMode;

  // Legacy primary location fields.
  district?: string;
  location?: string;

  // Multiple work locations.
  workLocations?: WorkLocation[];

  // ========================================
  // SERVICE DETAILS
  // ========================================

  coverImageUrl?: string | null;

  requirements?: string[];
  deliverables?: string[];
  includedItems?: string[];

  deliveryDays?: number | null;
  availability?: string;
}

// ==========================================
// CREATE DRAFT PAYLOAD
// ==========================================

// Drafts support incomplete service information.

export type CreateSkillDraftPayload = Partial<CreateSkillPayload>;

// ==========================================
// UPDATE SKILL PAYLOAD
// ==========================================

// Omitted field = leave unchanged on PATCH.
//
// Empty array = clear an existing list.
//
// Explicit null = clear supported nullable fields.

export type UpdateSkillPayload = Partial<CreateSkillPayload>;

// ==========================================
// PUBLIC SEARCH AND PAGINATION
// ==========================================

export interface SkillSearchParams {
  page?: number;
  limit?: number;

  q?: string;
  category?: string;
  district?: string;

  workMode?: ServiceWorkMode;
  pricingType?: ServicePricingType;
}

// ==========================================
// PAGINATION
// ==========================================

export interface SkillPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ==========================================
// NORMALIZED SKILL LIST RESPONSE
// ==========================================

export interface SkillListResponse {
  items: SkillService[];
  pagination: SkillPagination;
}

// ==========================================
// RAW SKILL LIST RESPONSE
// ==========================================

export interface RawSkillListResponse {
  items: RawSkillService[];
  pagination: SkillPagination;
}

// ==========================================
// GENERIC API RESPONSE
// ==========================================

export interface SkillApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

// ==========================================
// THUMBNAIL UPLOAD RESPONSE
// ==========================================

export interface SkillThumbnailResponse {
  coverImageUrl: string;
}
