import { z } from "zod";

// ==========================================
// ENUMS
// ==========================================

export const servicePricingTypes = ["HOURLY", "FIXED", "NEGOTIABLE"] as const;

export const serviceWorkModes = ["REMOTE", "ONSITE", "HYBRID"] as const;

// ==========================================
// VALIDATION LIMITS
// ==========================================

export const SKILL_VALIDATION_LIMITS = {
  experienceMax: 10,
  experienceItemMax: 100,

  educationMax: 10,
  educationItemMax: 200,

  languagesMax: 20,
  languageItemMax: 50,

  workLocationsMax: 20,
  districtMax: 100,
  locationMax: 200,
} as const;

// ==========================================
// REUSABLE VALIDATORS
// ==========================================

const optionalText = (max: number) => z.string().trim().max(max).optional();

// ==========================================
// PRICE VALIDATOR
// ==========================================

const optionalPositivePrice = z.preprocess((value) => {
  if (typeof value === "string") {
    const text = value.trim();

    if (!text) return null;

    if (/^\d+(?:\.\d+)?$/.test(text)) {
      return Number(text);
    }
  }

  return value;
}, z.number().finite().positive("Price must be greater than zero").nullable().optional());

// ==========================================
// COVER IMAGE URL VALIDATOR
// ==========================================

const coverImageUrlValidator = z.preprocess(
  (value) => (typeof value === "string" && !value.trim() ? null : value),

  z
    .string()
    .trim()
    .refine(
      (value) => {
        if (value.startsWith("/")) {
          return /^\/uploads\/skill-thumbnails\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(
            value,
          );
        }

        try {
          const url = new URL(value);

          return (
            (url.protocol === "http:" || url.protocol === "https:") &&
            !url.username &&
            !url.password
          );
        } catch {
          return false;
        }
      },
      {
        message: "Invalid cover image URL",
      },
    )
    .nullable()
    .optional(),
);

// ==========================================
// CURRENCY VALIDATOR
// ==========================================

const currencyValidator = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, "Use a 3-letter currency code")
  .transform((value) => value.toUpperCase());

// ==========================================
// GENERAL ITEM LIST
// ==========================================

const itemList = z.array(z.string().trim().min(1).max(500)).max(30);

// ==========================================
// PROFESSIONAL BACKGROUND LIST HELPER
// ==========================================

function professionalList(maxItems: number, maxLength: number, label: string) {
  return z.preprocess(
    (value) => {
      // Preserve omitted fields in PATCH requests.
      if (value === undefined) {
        return undefined;
      }

      // Support clearing existing values.
      if (value === null) {
        return [];
      }

      // Backward compatibility with old frontend.
      if (typeof value === "string") {
        const text = value.trim();

        return text ? [text] : [];
      }

      return value;
    },

    z
      .array(
        z
          .string()
          .trim()
          .min(1, `${label} cannot be empty`)
          .max(maxLength, `${label} must not exceed ${maxLength} characters`),
      )
      .max(
        maxItems,
        `You can add up to ${maxItems} ${label.toLowerCase()} entries`,
      )
      .optional(),
  );
}

// ==========================================
// MULTIPLE EXPERIENCE
// ==========================================

const experienceList = professionalList(
  SKILL_VALIDATION_LIMITS.experienceMax,
  SKILL_VALIDATION_LIMITS.experienceItemMax,
  "Experience",
);

// ==========================================
// MULTIPLE EDUCATION
// ==========================================

const educationList = professionalList(
  SKILL_VALIDATION_LIMITS.educationMax,
  SKILL_VALIDATION_LIMITS.educationItemMax,
  "Education",
);

// ==========================================
// MULTIPLE LANGUAGES
// ==========================================

const languageList = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Language cannot be empty")
      .max(
        SKILL_VALIDATION_LIMITS.languageItemMax,
        "Language must not exceed 50 characters",
      ),
  )
  .max(SKILL_VALIDATION_LIMITS.languagesMax, "You can add up to 20 languages");

// ==========================================
// SINGLE WORK LOCATION
// ==========================================

export const workLocationSchema = z
  .object({
    district: z
      .string()
      .trim()
      .max(
        SKILL_VALIDATION_LIMITS.districtMax,
        "District must not exceed 100 characters",
      ),

    location: z
      .string()
      .trim()
      .max(
        SKILL_VALIDATION_LIMITS.locationMax,
        "Location must not exceed 200 characters",
      ),
  })
  .refine((data) => data.district.length > 0 || data.location.length > 0, {
    path: ["district"],
    message: "Enter a district or location",
  });

// ==========================================
// MULTIPLE WORK LOCATIONS
// ==========================================
const workLocationList = z
  .array(workLocationSchema)
  .max(
    SKILL_VALIDATION_LIMITS.workLocationsMax,
    "You can add up to 20 work locations",
  );

// ==========================================
// BASE SKILL FIELDS
// ==========================================

// Keep defaults out of the base schema.
// PATCH requests must not overwrite omitted fields.

const skillFieldsSchema = z.object({
  // ========================================
  // BASIC INFORMATION
  // ========================================
  title: z.string().trim().min(5).max(150),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(30).max(10000),
  skills: z.array(z.string().trim().min(1).max(100)).min(1).max(30),

  // ========================================
  // PROFESSIONAL BACKGROUND
  // ========================================
  experience: experienceList,
  education: educationList,
  languages: languageList,

  // ========================================
  // PRICING
  // ========================================
  pricingType: z.enum(servicePricingTypes),
  hourlyRate: optionalPositivePrice,
  fixedPrice: optionalPositivePrice,
  isNegotiable: z.boolean(),
  currency: currencyValidator,

  // ========================================
  // WORK MODE & LOCATIONS
  // ========================================
  workMode: z.enum(serviceWorkModes),

  // Legacy fields for existing frontend,
  // search filters and service cards.
  district: optionalText(SKILL_VALIDATION_LIMITS.districtMax),
  location: optionalText(SKILL_VALIDATION_LIMITS.locationMax),

  // New multiple-location field.
  workLocations: workLocationList.optional(),

  // ========================================
  // SERVICE THUMBNAIL
  // ========================================
  coverImageUrl: coverImageUrlValidator,

  // ========================================
  // SERVICE INFORMATION
  // ========================================
  requirements: itemList,
  deliverables: itemList,
  includedItems: itemList,

  // ========================================
  // DELIVERY & AVAILABILITY
  // ========================================
  deliveryDays: z.number().int().positive().max(365).nullable().optional(),
  availability: optionalText(200),
});

// ==========================================
// CREATION DEFAULTS
// ==========================================

const creationDefaults = {
  currency: currencyValidator.default("BDT"),
  isNegotiable: z.boolean().default(false),
  requirements: itemList.default([]),
  deliverables: itemList.default([]),
  includedItems: itemList.default([]),
  languages: languageList.default([]),
};

// ==========================================
// COMPLETE SERVICE
// ==========================================

export const createSkillSchema = skillFieldsSchema
  .extend(creationDefaults)
  .superRefine((data, ctx) => {
    // ======================================
    // HOURLY PRICING
    // ======================================

    if (data.pricingType === "HOURLY" && data.hourlyRate == null) {
      ctx.addIssue({
        code: "custom",
        path: ["hourlyRate"],
        message: "Hourly rate is required",
      });
    }

    // ======================================
    // FIXED PRICING
    // ======================================

    if (data.pricingType === "FIXED" && data.fixedPrice == null) {
      ctx.addIssue({
        code: "custom",
        path: ["fixedPrice"],
        message: "Fixed price is required",
      });
    }

    // ======================================
    // NEGOTIABLE PRICING
    // ======================================

    if (data.pricingType === "NEGOTIABLE" && !data.isNegotiable) {
      ctx.addIssue({
        code: "custom",
        path: ["isNegotiable"],
        message: "Negotiable pricing must be enabled",
      });
    }
  });

// ==========================================
// CREATE DRAFT
// ==========================================

export const createSkillDraftSchema = skillFieldsSchema
  .partial()
  .extend(creationDefaults);

// ==========================================
// UPDATE SERVICE
// ==========================================

export const updateSkillSchema = skillFieldsSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field is required",
  });

// ==========================================
// PUBLIC QUERY
// ==========================================

export const skillQuerySchema = z.object({
  page: z.coerce
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER)
    .default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
  q: z.string().trim().max(150).optional(),
  category: z.string().trim().max(100).optional(),

  district: z
    .string()
    .trim()
    .max(SKILL_VALIDATION_LIMITS.districtMax)
    .optional(),

  workMode: z.enum(serviceWorkModes).optional(),

  pricingType: z.enum(servicePricingTypes).optional(),
});

// ==========================================
// EXPORTED TYPES
// ==========================================

export type WorkLocation = z.infer<typeof workLocationSchema>;
export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type CreateSkillDraftInput = z.infer<typeof createSkillDraftSchema>;
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
export type SkillQueryInput = z.infer<typeof skillQuerySchema>;
