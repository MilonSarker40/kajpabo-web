import { z } from "zod";
import { EmploymentType, JobEmploymentType, JobWorkMode } from "@prisma/client";

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_EDUCATION_ENTRIES = 20;
const MAX_EXPERIENCE_ENTRIES = 20;
const MAX_SKILLS = 20;
const MAX_REQUIREMENTS = 20;
const MAX_BENEFITS = 20;
const MAX_QUALIFICATION_LENGTH = 3000;

const qualificationTextSchema = z
  .string()
  .trim()
  .min(1, "Requirement cannot be empty")
  .max(MAX_QUALIFICATION_LENGTH);

const employmentTypesSchema = z
  .array(z.nativeEnum(JobEmploymentType))
  .min(1, "Select at least one employment type")
  .max(6, "Select at most six employment types")
  .refine((items) => new Set(items).size === items.length, {
    message: "Employment types must be unique",
  });

const workModeSchema = z.nativeEnum(JobWorkMode);

function validateEmploymentSelection(
  data: {
    employmentType?: EmploymentType;
    employmentTypes?: JobEmploymentType[];
    workMode?: JobWorkMode;
  },
  ctx: z.RefinementCtx,
  required: boolean,
) {
  if (required && !data.employmentType && !data.employmentTypes?.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["employmentTypes"],
      message: "Select at least one employment type",
    });
  }
  if (required && data.employmentTypes?.length && !data.workMode) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["workMode"],
      message: "Select a workplace type",
    });
  }
  if (
    !data.employmentTypes &&
    data.employmentType === "REMOTE" &&
    data.workMode !== undefined &&
    data.workMode !== "REMOTE"
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["workMode"],
      message: "Legacy remote employment must use remote workplace mode",
    });
  }
}

// ==========================================
// COMMON VALIDATORS
// ==========================================

const optionalText = (max: number) => z.string().trim().max(max).optional();

const companyIdSchema = z
  .string()
  .uuid("Invalid company ID")
  .nullable()
  .optional();

const salarySchema = z
  .number()
  .finite()
  .min(0, "Salary cannot be negative")
  .max(1_000_000_000, "Salary is too large");

const vacanciesSchema = z
  .number()
  .int("Vacancies must be a whole number")
  .min(1, "At least one vacancy is required")
  .max(10000, "Vacancies cannot exceed 10000");

const applicationDeadlineSchema = z
  .string()
  .datetime({ offset: true })
  .nullable()
  .optional();

// ==========================================
// EDUCATION VALIDATION
// ==========================================

export const jobEducationSchema = z.object({
  degree: z
    .string()
    .trim()
    .min(1, "Degree is required")
    .max(150, "Degree cannot exceed 150 characters"),

  institution: z
    .string()
    .trim()
    .min(1, "Institution is required")
    .max(180, "Institution cannot exceed 180 characters"),

  fieldOfStudy: z
    .string()
    .trim()
    .max(150, "Field of study cannot exceed 150 characters"),

  passingYear: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Passing year must be a valid 4-digit year"),
});

const educationSchema = z
  .array(z.union([qualificationTextSchema, jobEducationSchema]))
  .max(
    MAX_EDUCATION_ENTRIES,
    `Maximum ${MAX_EDUCATION_ENTRIES} education entries allowed`,
  )
  .nullable()
  .optional();

// ==========================================
// EXPERIENCE VALIDATION
// ==========================================

export const jobExperienceSchema = z
  .object({
    jobTitle: z
      .string()
      .trim()
      .min(1, "Job title is required")
      .max(180, "Job title cannot exceed 180 characters"),

    companyName: z
      .string()
      .trim()
      .min(1, "Company name is required")
      .max(180, "Company name cannot exceed 180 characters"),

    employmentType: z.nativeEnum(EmploymentType),

    startDate: z.string().date("Invalid start date"),

    endDate: z.string().date("Invalid end date").nullable(),

    currentlyWorking: z.boolean(),

    description: z
      .string()
      .trim()
      .max(2000, "Description cannot exceed 2000 characters"),
  })
  .superRefine((data, ctx) => {
    // Current employment must not have an end date.
    if (data.currentlyWorking && data.endDate !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date must be empty for current employment",
        path: ["endDate"],
      });
    }

    // Previous employment must have an end date.
    if (!data.currentlyWorking && data.endDate === null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date is required",
        path: ["endDate"],
      });
    }

    // End date cannot be earlier than start date.
    if (data.endDate && data.endDate < data.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "End date cannot be before start date",
        path: ["endDate"],
      });
    }
  });

const experienceSchema = z
  .array(z.union([qualificationTextSchema, jobExperienceSchema]))
  .max(
    MAX_EXPERIENCE_ENTRIES,
    `Maximum ${MAX_EXPERIENCE_ENTRIES} experience entries allowed`,
  )
  .nullable()
  .optional();

// ==========================================
// ARRAY VALIDATORS
// NO DEFAULT VALUES IN BASE SCHEMA
// ==========================================

const skillsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Skill cannot be empty")
      .max(50, "Skill cannot exceed 50 characters"),
  )
  .max(MAX_SKILLS, `Maximum ${MAX_SKILLS} skills allowed`);

const requirementsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Requirement cannot be empty")
      .max(200, "Requirement cannot exceed 200 characters"),
  )
  .max(MAX_REQUIREMENTS, `Maximum ${MAX_REQUIREMENTS} requirements allowed`);

const benefitsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Benefit cannot be empty")
      .max(200, "Benefit cannot exceed 200 characters"),
  )
  .max(MAX_BENEFITS, `Maximum ${MAX_BENEFITS} benefits allowed`);

// ==========================================
// BASE JOB FIELDS
// ==========================================

const jobFields = {
  // Company
  companyId: companyIdSchema,

  // Basic Information
  title: z
    .string()
    .trim()
    .min(5, "Job title must be at least 5 characters")
    .max(180, "Job title cannot exceed 180 characters"),

  description: z
    .string()
    .trim()
    .min(30, "Description must be at least 30 characters")
    .max(20000, "Description cannot exceed 20000 characters"),

  category: z
    .string()
    .trim()
    .min(2, "Category is required")
    .max(100, "Category cannot exceed 100 characters"),

  // Legacy single-select and new multi-select payloads.
  employmentType: z.nativeEnum(EmploymentType).optional(),
  employmentTypes: employmentTypesSchema.optional(),
  workMode: workModeSchema.optional(),

  vacancies: vacanciesSchema,

  // Location
  district: optionalText(100),

  // Multiple Education Entries
  education: educationSchema,

  // Multiple Experience Entries
  experience: experienceSchema,

  // Salary
  salaryMin: salarySchema.nullable().optional(),

  salaryMax: salarySchema.nullable().optional(),

  // Application Deadline
  applicationDeadline: applicationDeadlineSchema,

  // Required Skills
  skills: skillsSchema,

  // Job Requirements
  requirements: requirementsSchema,

  // Employee Benefits
  benefits: benefitsSchema,
};

// ==========================================
// SALARY RANGE VALIDATION
// ==========================================

function validateSalaryRange(data: {
  salaryMin?: number | null;
  salaryMax?: number | null;
}) {
  if (data.salaryMin == null || data.salaryMax == null) {
    return true;
  }

  return data.salaryMin <= data.salaryMax;
}

// ==========================================
// CREATE JOB SCHEMA
// ==========================================

export const createJobSchema = z
  .object({
    ...jobFields,

    // Defaults are applied only during job creation.
    vacancies: vacanciesSchema.default(1),

    skills: skillsSchema.default([]),

    requirements: requirementsSchema.default([]),

    benefits: benefitsSchema.default([]),
  })
  .strict()
  .superRefine((data, ctx) => validateEmploymentSelection(data, ctx, true))
  .refine(validateSalaryRange, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMax"],
  });

// ==========================================
// UPDATE JOB SCHEMA
// ==========================================

export const updateJobSchema = z
  .object(jobFields)
  .partial()
  .strict()
  .superRefine((data, ctx) => validateEmploymentSelection(data, ctx, false))
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update a job",
  })
  .refine(validateSalaryRange, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMax"],
  });

// ==========================================
// JOB SEARCH SCHEMA
// ==========================================

export const jobSearchSchema = z.object({
  q: z.string().trim().max(150).optional(),

  category: z.string().trim().max(100).optional(),

  district: z.string().trim().max(100).optional(),

  employmentType: z
    .union([z.nativeEnum(EmploymentType), z.nativeEnum(JobEmploymentType)])
    .optional(),

  // Optional any-of filter, accepts comma-separated or repeated query values.
  employmentTypes: z.preprocess(
    (value) =>
      typeof value === "string"
        ? value.split(",").map((item) => item.trim())
        : value,
    employmentTypesSchema.optional(),
  ),
  workMode: workModeSchema.optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type JobEducationInput = z.infer<typeof jobEducationSchema>;

export type JobExperienceInput = z.infer<typeof jobExperienceSchema>;

export type CreateJobInput = z.infer<typeof createJobSchema>;

export type UpdateJobInput = z.infer<typeof updateJobSchema>;

export type JobSearchInput = z.infer<typeof jobSearchSchema>;

// ==========================================
// MULTI-STEP JOB POSTING
// ==========================================

export const TOTAL_JOB_POSTING_STEPS = 5;

export const REQUIRED_JOB_POSTING_STEPS = 4;

// ==========================================
// STEP 1: BASIC INFORMATION
// ==========================================

export const jobPostingStep1Schema = z
  .object({
    title: jobFields.title,

    description: jobFields.description,

    category: jobFields.category,

    // Company is required for the new job wizard.
    companyId: z.string().trim().uuid("Please select a valid company"),

    employmentType: jobFields.employmentType,
    employmentTypes: jobFields.employmentTypes,
    workMode: jobFields.workMode,

    vacancies: vacanciesSchema,

    district: jobFields.district,
  })
  .strict()
  .superRefine((data, ctx) => validateEmploymentSelection(data, ctx, true));

// ==========================================
// STEP 2: EDUCATION & EXPERIENCE
// ==========================================

export const jobPostingStep2Schema = z
  .object({
    education: z
      .array(z.union([qualificationTextSchema, jobEducationSchema]))
      .max(
        MAX_EDUCATION_ENTRIES,
        `Maximum ${MAX_EDUCATION_ENTRIES} education entries allowed`,
      )
      .nullable(),

    experience: z
      .array(z.union([qualificationTextSchema, jobExperienceSchema]))
      .max(
        MAX_EXPERIENCE_ENTRIES,
        `Maximum ${MAX_EXPERIENCE_ENTRIES} experience entries allowed`,
      )
      .nullable(),
  })
  .strict();

// ==========================================
// STEP 3: SALARY & APPLICATION DEADLINE
// ==========================================

export const jobPostingStep3Schema = z
  .object({
    salaryMin: salarySchema.nullable(),

    salaryMax: salarySchema.nullable(),

    applicationDeadline: z
      .string()
      .datetime({
        offset: true,
      })
      .nullable(),
  })
  .strict()
  .refine(validateSalaryRange, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMax"],
  });

// ==========================================
// STEP 4: SKILLS, REQUIREMENTS & BENEFITS
// ==========================================

export const jobPostingStep4Schema = z
  .object({
    skills: skillsSchema,

    requirements: requirementsSchema,

    benefits: benefitsSchema,
  })
  .strict();

// ==========================================
// CREATE JOB POSTING DRAFT
// FIRST STEP ONLY
// ==========================================

export const createJobPostingDraftSchema = jobPostingStep1Schema;

// ==========================================
// SAVE INDIVIDUAL JOB POSTING STEP
// ==========================================

export const saveJobPostingStepSchema = z.discriminatedUnion("step", [
  // STEP 1
  z
    .object({
      step: z.literal(1),

      data: jobPostingStep1Schema,
    })
    .strict(),

  // STEP 2
  z
    .object({
      step: z.literal(2),

      data: jobPostingStep2Schema,
    })
    .strict(),

  // STEP 3
  z
    .object({
      step: z.literal(3),

      data: jobPostingStep3Schema,
    })
    .strict(),

  // STEP 4
  z
    .object({
      step: z.literal(4),

      data: jobPostingStep4Schema,
    })
    .strict(),
]);

// ==========================================
// JOB POSTING ROUTE PARAMETER
// ==========================================

export const jobPostingIdSchema = z.string().uuid("Invalid job ID");

// ==========================================
// JOB POSTING TYPES
// ==========================================

export type JobPostingStep = 1 | 2 | 3 | 4 | 5;
export type JobPostingDataStep = 1 | 2 | 3 | 4;
export type JobPostingStep1Input = z.infer<typeof jobPostingStep1Schema>;
export type JobPostingStep2Input = z.infer<typeof jobPostingStep2Schema>;
export type JobPostingStep3Input = z.infer<typeof jobPostingStep3Schema>;
export type JobPostingStep4Input = z.infer<typeof jobPostingStep4Schema>;
export type CreateJobPostingDraftInput = z.infer<
  typeof createJobPostingDraftSchema
>;
export type SaveJobPostingStepInput = z.infer<typeof saveJobPostingStepSchema>;
