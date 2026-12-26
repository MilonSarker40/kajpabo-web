import type {
  RawSkillService,
  ServicePricingType,
  ServiceWorkMode,
  SkillPrice,
  SkillService,
  SkillStatus,
  WorkLocation,
} from "./skill.types";

// ==========================================
// SHARED LIMITS — MATCH BACKEND VALIDATION
// ==========================================

export const SKILL_LIMITS = {
  // Basic information
  titleMin: 5,
  titleMax: 150,

  categoryMin: 2,
  categoryMax: 100,

  descriptionMin: 30,
  descriptionMax: 10000,

  // Skills
  skillsMin: 1,
  skillsMax: 30,
  skillLengthMax: 100,

  // Professional background
  experienceItemsMax: 10,
  experienceLengthMax: 100,

  educationItemsMax: 10,
  educationLengthMax: 200,

  // Legacy character limits
  // Retained for existing components.
  experienceMax: 100,
  educationMax: 200,

  // Languages
  languagesMax: 20,
  languageLengthMax: 50,

  // Work locations
  workLocationsMax: 20,
  districtMax: 100,
  locationMax: 200,

  // Service details
  listItemsMax: 30,
  listItemLengthMax: 500,

  deliveryDaysMin: 1,
  deliveryDaysMax: 365,

  availabilityMax: 200,

  // Thumbnail
  thumbnailMaxSizeMB: 2,
  thumbnailMaxSizeBytes: 2 * 1024 * 1024,

  // Search and pagination
  searchMax: 150,
  pageSize: 12,
  maxPageSize: 50,
} as const;

// ==========================================
// THUMBNAIL CONFIGURATION
// ==========================================

export const SKILL_THUMBNAIL_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const SKILL_THUMBNAIL_ALLOWED_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
] as const;

export const SKILL_THUMBNAIL_ACCEPT =
  ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp";

// ==========================================
// SKILL CATEGORIES
// ==========================================

// These are suggestions, not an exclusive
// list of backend categories.

export const SKILL_CATEGORIES = [
  "Web Development",
  "Mobile App Development",
  "UI/UX Design",
  "Graphic Design",
  "Digital Marketing",
  "Content Writing",
  "SEO",
  "Video Editing",
  "Data Entry",
] as const;

// ==========================================
// STATUS
// ==========================================

export const SKILL_STATUSES: readonly SkillStatus[] = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "PAUSED",
];

export const SKILL_STATUS_LABELS: Record<SkillStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Under Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  PAUSED: "Paused",
};

export const SKILL_STATUS_STYLES: Record<SkillStatus, string> = {
  DRAFT: "bg-gray-100 text-gray-700",
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-red-100 text-red-800",
  PAUSED: "bg-slate-100 text-slate-700",
};

// ==========================================
// STATUS ACTION PERMISSIONS
// ==========================================

// Entry to the edit page is blocked while
// pending or paused.
//
// Backend PATCH still allows pending records
// to finish multi-step edits.

export function canEditSkill(status: SkillStatus): boolean {
  return status === "DRAFT" || status === "REJECTED" || status === "APPROVED";
}

export function canSubmitSkill(status: SkillStatus): boolean {
  return status === "DRAFT" || status === "REJECTED";
}

export function canPauseSkill(status: SkillStatus): boolean {
  return status === "APPROVED";
}

export function canResumeSkill(status: SkillStatus): boolean {
  return status === "PAUSED";
}

// Match current My Skills UI.
// Backend ownership remains authoritative.

export function canDeleteSkill(status: SkillStatus): boolean {
  return status !== "PENDING";
}

// ==========================================
// PRICING TYPES
// ==========================================

export const SKILL_PRICING_TYPES: readonly {
  value: ServicePricingType;
  label: string;
}[] = [
  {
    value: "HOURLY",
    label: "Hourly Rate",
  },
  {
    value: "FIXED",
    label: "Fixed Price",
  },
  {
    value: "NEGOTIABLE",
    label: "Negotiable",
  },
];

// ==========================================
// WORK MODES
// ==========================================

export const SKILL_WORK_MODES: readonly {
  value: ServiceWorkMode;
  label: string;
}[] = [
  {
    value: "REMOTE",
    label: "Remote",
  },
  {
    value: "ONSITE",
    label: "On-site",
  },
  {
    value: "HYBRID",
    label: "Hybrid",
  },
];

// ==========================================
// PRICING LABELS
// ==========================================

export const SKILL_PRICING_LABELS: Record<ServicePricingType, string> = {
  HOURLY: "Hourly Rate",
  FIXED: "Fixed Price",
  NEGOTIABLE: "Negotiable",
};

// ==========================================
// WORK MODE LABELS
// ==========================================

export const SKILL_WORK_MODE_LABELS: Record<ServiceWorkMode, string> = {
  REMOTE: "Remote",
  ONSITE: "On-site",
  HYBRID: "Hybrid",
};

// ==========================================
// DEFAULT CURRENCY
// ==========================================

export const DEFAULT_SKILL_CURRENCY = "BDT";

// ==========================================
// NORMALIZATION HELPERS
// ==========================================

function normalizeText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// ==========================================
// NORMALIZE STRING ARRAY
// ==========================================

// Supports:
// - Legacy string values
// - New string arrays
// - Null or undefined
// - Invalid JSON values
//
// Empty strings and duplicate values are removed.

export function normalizeStringArray(value: unknown): string[] {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? [value]
      : [];

  const result: string[] = [];
  const seen = new Set<string>();

  for (const item of items) {
    if (typeof item !== "string") {
      continue;
    }

    const text = item.trim();

    if (!text) {
      continue;
    }

    const key = text.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    result.push(text);
  }

  return result;
}

// ==========================================
// NORMALIZE WORK LOCATIONS
// ==========================================

export function normalizeWorkLocations(
  value: unknown,
  legacyDistrict?: string | null,
  legacyLocation?: string | null,
): WorkLocation[] {
  const result: WorkLocation[] = [];
  const seen = new Set<string>();

  // ========================================
  // NEW JSON ARRAY STRUCTURE
  // ========================================

  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item !== "object" || item === null || Array.isArray(item)) {
        continue;
      }

      const record = item as Record<string, unknown>;

      const district = normalizeText(record.district);

      const location = normalizeText(record.location);

      // Ignore completely empty locations.
      if (!district && !location) {
        continue;
      }

      const key = JSON.stringify([
        district.toLowerCase(),
        location.toLowerCase(),
      ]);

      // Ignore duplicate locations.
      if (seen.has(key)) {
        continue;
      }

      seen.add(key);

      result.push({
        district,
        location,
      });
    }

    // An explicit empty array is intentional.
    // Do not restore old legacy values.
    return result;
  }

  // ========================================
  // LEGACY LOCATION FALLBACK
  // ========================================

  const district = normalizeText(legacyDistrict);

  const location = normalizeText(legacyLocation);

  if (district || location) {
    result.push({
      district,
      location,
    });
  }

  return result;
}

// ==========================================
// RAW API TO NORMALIZED UI MODEL
// ==========================================

export function normalizeSkillService(skill: RawSkillService): SkillService {
  const workLocations = normalizeWorkLocations(
    skill.workLocations,
    skill.district,
    skill.location,
  );

  const primaryLocation = workLocations[0];

  return {
    ...skill,

    // ======================================
    // BASIC INFORMATION
    // ======================================

    title: skill.title ?? "",

    slug: skill.slug?.trim() || skill.id,

    category: skill.category ?? "",

    description: skill.description ?? "",

    // ======================================
    // PROFESSIONAL BACKGROUND
    // ======================================

    skills: normalizeStringArray(skill.skills),

    experience: normalizeStringArray(skill.experience),

    education: normalizeStringArray(skill.education),

    languages: normalizeStringArray(skill.languages),

    // ======================================
    // WORK LOCATIONS
    // ======================================

    workLocations,

    // Keep legacy fields synchronized with
    // the first normalized work location.

    district: primaryLocation?.district || null,

    location: primaryLocation?.location || null,

    // ======================================
    // SERVICE DETAILS
    // ======================================

    requirements: normalizeStringArray(skill.requirements),

    deliverables: normalizeStringArray(skill.deliverables),

    includedItems: normalizeStringArray(skill.includedItems),
  };
}

// ==========================================
// FORMAT WORK LOCATION
// ==========================================

export function formatWorkLocation(item: WorkLocation): string {
  return [normalizeText(item.location), normalizeText(item.district)]
    .filter(Boolean)
    .join(", ");
}

// ==========================================
// FORMAT ALL WORK LOCATIONS
// ==========================================

export function formatSkillWorkLocations(
  skill: Pick<SkillService, "workLocations" | "district" | "location">,
): string {
  const locations = normalizeWorkLocations(
    skill.workLocations,
    skill.district,
    skill.location,
  );

  const formatted = locations.map(formatWorkLocation).filter(Boolean);

  return formatted.length ? formatted.join(" • ") : "Not specified";
}

// ==========================================
// PRICE FORMATTERS
// ==========================================

function toPositivePrice(value: SkillPrice | undefined): number | null {
  if (value == null) {
    return null;
  }

  if (typeof value === "string" && !value.trim()) {
    return null;
  }

  const amount = Number(value);

  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

// ==========================================
// FORMAT SKILL AMOUNT
// ==========================================

export function formatSkillAmount(
  value: SkillPrice | undefined,
  currency = DEFAULT_SKILL_CURRENCY,
): string | null {
  const amount = toPositivePrice(value);

  if (amount === null) {
    return null;
  }

  const rawCurrency = currency?.trim().toUpperCase() || DEFAULT_SKILL_CURRENCY;

  const code = /^[A-Z]{3}$/.test(rawCurrency)
    ? rawCurrency
    : DEFAULT_SKILL_CURRENCY;

  const prefix = code === "BDT" ? "৳" : `${code} `;

  return `${prefix}${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

// ==========================================
// FORMAT SKILL PRICE
// ==========================================

export function formatSkillPrice(
  skill: Pick<
    SkillService,
    "pricingType" | "isNegotiable" | "hourlyRate" | "fixedPrice" | "currency"
  >,
): string {
  const hourly = formatSkillAmount(skill.hourlyRate, skill.currency);

  const fixed = formatSkillAmount(skill.fixedPrice, skill.currency);

  switch (skill.pricingType) {
    case "NEGOTIABLE":
      return "Negotiable";

    case "HOURLY":
      return hourly ? `${hourly} / hr` : "Contact for price";

    case "FIXED":
      return fixed ?? "Contact for price";

    default:
      // Legacy records without an explicit
      // pricing type.

      if (skill.isNegotiable) {
        return "Negotiable";
      }

      if (hourly && !fixed) {
        return `${hourly} / hr`;
      }

      if (fixed && !hourly) {
        return fixed;
      }

      return "Contact for price";
  }
}

// ==========================================
// FORMAT SKILL DATE
// ==========================================

export function formatSkillDate(value?: string | null): string {
  if (!value) {
    return "Not specified";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not specified";
  }

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

// ==========================================
// SKILL DETAILS ROUTE
// ==========================================

export function getSkillHref(skill: Pick<SkillService, "id" | "slug">): string {
  return `/skills/${encodeURIComponent(skill.slug?.trim() || skill.id)}`;
}
