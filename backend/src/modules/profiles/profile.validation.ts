import { z } from "zod";

// ==========================================
// SHARED LIMITS
// Keep these aligned with EmployeeProfileWizard.
// ==========================================

const MAX_EDUCATION = 30;
const MAX_EXPERIENCE = 30;
const MAX_SKILLS = 50;
const MAX_SKILL_LENGTH = 60;
const MAX_DRAFT_BYTES = 64 * 1024;

// ==========================================
// DATE HELPERS
// ==========================================

function todayInDhaka(): string {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(value + "T00:00:00.000Z");

  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

// Accept both a calendar date and the existing ISO datetime payload.
// A date of birth is stored as a calendar date at midnight UTC.
const calendarDateInput = z
  .union([
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    z.string().datetime({ offset: true }),
  ])
  .transform((value) => value.slice(0, 10))
  .refine(isCalendarDate, {
    message: "Invalid calendar date",
  });

const dateOfBirthSchema = calendarDateInput
  .refine((value) => value <= todayInDhaka(), {
    message: "Date of birth cannot be in the future",
  })
  .transform((value) => new Date(value + "T00:00:00.000Z"));

// Empty optional dates remain empty strings for existing JSON records.
const optionalWorkDate = z
  .union([z.literal(""), calendarDateInput])
  .nullable()
  .optional()
  .transform((value) => value ?? "")
  .refine((value) => value === "" || value <= todayInDhaka(), {
    message: "Work dates cannot be in the future",
  });

// Older profile forms may send years as numbers instead of strings.
const optionalYear = z
  .union([z.string().trim(), z.number().int()])
  .nullable()
  .optional()
  .transform((value) => (value == null ? "" : String(value)))
  .refine(
    (value) =>
      value === "" ||
      (/^\d{4}$/.test(value) &&
        Number(value) >= 1900 &&
        Number(value) <= Number(todayInDhaka().slice(0, 4)) + 10),
    { message: "Enter a valid four-digit education year" },
  );

// ==========================================
// TEXT AND URL HELPERS
// ==========================================

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((value) => value ?? "");

const portfolioUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      try {
        const url = new URL(value);
        return url.protocol === "http:" || url.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Portfolio URL must begin with http:// or https://" },
  );

// ==========================================
// EDUCATION
// Accept legacy aliases, return canonical fields.
// ==========================================

export const educationItemSchema = z
  .object({
    institution: optionalText(200),
    school: optionalText(200),
    university: optionalText(200),
    degree: optionalText(150),
    title: optionalText(150),
    qualification: optionalText(150),
    fieldOfStudy: optionalText(150),
    department: optionalText(150),
    startYear: optionalYear,
    endYear: optionalYear,
    description: optionalText(1000),
  })
  .transform((item) => ({
    institution: item.institution || item.school || item.university,
    degree: item.degree || item.title || item.qualification,
    fieldOfStudy: item.fieldOfStudy || item.department,
    department: item.fieldOfStudy || item.department,
    startYear: item.startYear,
    endYear: item.endYear,
    description: item.description,
  }))
  .superRefine((item, ctx) => {
    if (!item.institution) {
      ctx.addIssue({
        code: "custom",
        path: ["institution"],
        message: "Institution is required",
      });
    }

    if (!item.degree) {
      ctx.addIssue({
        code: "custom",
        path: ["degree"],
        message: "Degree is required",
      });
    }

    if (
      item.startYear &&
      item.endYear &&
      Number(item.endYear) < Number(item.startYear)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["endYear"],
        message: "End year cannot be before start year",
      });
    }
  });

// ==========================================
// WORK EXPERIENCE
// ==========================================

export const experienceItemSchema = z
  .object({
    company: optionalText(200),
    companyName: optionalText(200),
    position: optionalText(150),
    jobTitle: optionalText(150),
    title: optionalText(150),
    employmentType: optionalText(100),
    location: optionalText(200),
    startDate: optionalWorkDate,
    endDate: optionalWorkDate,
    currentlyWorking: z.boolean().default(false),
    description: optionalText(2000),
  })
  .transform((item) => ({
    company: item.company || item.companyName,
    position: item.position || item.jobTitle || item.title,
    jobTitle: item.position || item.jobTitle || item.title,
    employmentType: item.employmentType || "FULL_TIME",
    location: item.location,
    startDate: item.startDate,
    endDate: item.currentlyWorking ? "" : item.endDate,
    currentlyWorking: item.currentlyWorking,
    description: item.description,
  }))
  .superRefine((item, ctx) => {
    if (!item.company) {
      ctx.addIssue({
        code: "custom",
        path: ["company"],
        message: "Company is required",
      });
    }

    if (!item.position) {
      ctx.addIssue({
        code: "custom",
        path: ["position"],
        message: "Position is required",
      });
    }

    if (item.startDate && item.endDate && item.endDate < item.startDate) {
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "End date cannot be before start date",
      });
    }
  });

// ==========================================
// SKILLS
// Preserve input casing and remove duplicates.
// ==========================================

const skillsSchema = z
  .array(z.string().trim().min(1).max(MAX_SKILL_LENGTH))
  .max(MAX_SKILLS)
  .transform((skills) => {
    const seen = new Set<string>();

    return skills.filter((skill) => {
      const key = skill.toLowerCase();

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    });
  });

// ==========================================
// DRAFT DATA
// Keep the existing flexible object structure;
// enforce a reasonable size limit.
// ==========================================

const jsonObjectSchema = z.record(z.string(), z.unknown()).refine(
  (value) => {
    try {
      const json = JSON.stringify(value);
      return (
        typeof json === "string" &&
        Buffer.byteLength(json, "utf8") <= MAX_DRAFT_BYTES
      );
    } catch {
      return false;
    }
  },
  {
    message: "Profile draft data is invalid or exceeds 64 KB",
  },
);

// ==========================================
// UPDATE MY PROFILE
// PATCH supports partial updates.
// Do not require all profile fields on every request.
// The service calculates overall profile completion.
// ==========================================

export const updateProfileSchema = z
  .object({
    headline: z.string().trim().max(150).nullable().optional(),
    summary: z.string().trim().max(5000).nullable().optional(),
    dateOfBirth: dateOfBirthSchema.nullable().optional(),
    district: z.string().trim().max(100).nullable().optional(),
    address: z.string().trim().max(500).nullable().optional(),
    skills: skillsSchema.optional(),

    education: z
      .array(educationItemSchema)
      .max(MAX_EDUCATION)
      .nullable()
      .optional(),

    experience: z
      .array(experienceItemSchema)
      .max(MAX_EXPERIENCE)
      .nullable()
      .optional(),

    portfolioUrl: portfolioUrlSchema.nullable().optional(),

    // Preserve existing custom/legacy availability values.
    availability: z.string().trim().max(100).nullable().optional(),

    draftData: jsonObjectSchema.nullable().optional(),

    // The current wizard uses 5 steps; retain the existing API range.
    completedSteps: z.number().int().min(0).max(10).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one profile field is required",
  });

// ==========================================
// PROFILE PROGRESS
// ==========================================

export const profileProgressSchema = z
  .object({
    completedSteps: z.number().int().min(0).max(10),
  })
  .strict();

// ==========================================
// PUBLIC PROFILE ROUTE PARAMS
// ==========================================

export const publicProfileParamsSchema = z
  .object({
    userId: z.string().uuid("Invalid user ID"),
  })
  .strict();

// ==========================================
// TYPES
// ==========================================

export type EducationItemDto = z.infer<typeof educationItemSchema>;
export type ExperienceItemDto = z.infer<typeof experienceItemSchema>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type ProfileProgressDto = z.infer<typeof profileProgressSchema>;
