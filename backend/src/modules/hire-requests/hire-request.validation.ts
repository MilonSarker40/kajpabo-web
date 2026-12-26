import { z } from "zod";

// ==========================================
// VALIDATION LIMITS
// ==========================================

export const HIRE_REQUEST_LIMITS = {
  titleMin: 5,
  titleMax: 150,
  descriptionMin: 20,
  descriptionMax: 5000,
  budgetMin: 0.01,
  budgetMax: 1_000_000_000,
} as const;

// ==========================================
// HIRE REQUEST DECISIONS
// ==========================================

export const HIRE_REQUEST_DECISIONS = ["ACCEPTED", "REJECTED"] as const;

// ==========================================
// BUDGET VALIDATION
// ==========================================

const budgetSchema = z
  .union([
    z.number(),

    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,2})?$/, "Enter a valid budget")
      .transform(Number),
  ])
  .pipe(
    z
      .number()
      .finite("Budget must be a valid number")
      .min(HIRE_REQUEST_LIMITS.budgetMin, "Budget must be greater than zero")
      .max(
        HIRE_REQUEST_LIMITS.budgetMax,
        "Budget exceeds the maximum allowed amount",
      )
      .refine((value) => Math.round(value * 100) / 100 === value, {
        message: "Budget cannot have more than two decimal places",
      }),
  )
  .optional();

// ==========================================
// DEADLINE VALIDATION
// ==========================================

const deadlineSchema = z
  .string()
  .trim()
  .datetime({
    offset: true,
    message: "Invalid deadline date",
  })
  .transform((value) => new Date(value))
  .refine(
    (value) => Number.isFinite(value.getTime()) && value.getTime() > Date.now(),
    {
      message: "Deadline must be in the future",
    },
  )
  .optional();

// ==========================================
// CREATE HIRE REQUEST
// CLIENT -> EMPLOYEE
// ==========================================

export const createHireRequestSchema = z
  .object({
    skillServiceId: z.string().uuid("Invalid skill service ID"),

    // PROJECT TITLE

    title: z
      .string()
      .trim()
      .min(HIRE_REQUEST_LIMITS.titleMin, "Title must be at least 5 characters")
      .max(HIRE_REQUEST_LIMITS.titleMax, "Title cannot exceed 150 characters"),

    // PROJECT DESCRIPTION

    description: z
      .string()
      .trim()
      .min(
        HIRE_REQUEST_LIMITS.descriptionMin,
        "Description must be at least 20 characters",
      )
      .max(
        HIRE_REQUEST_LIMITS.descriptionMax,
        "Description cannot exceed 5000 characters",
      ),

    // OPTIONAL PROJECT BUDGET

    budget: budgetSchema,

    // OPTIONAL PROJECT DEADLINE

    deadline: deadlineSchema,
  })
  .strict();

// ==========================================
// RESPOND TO HIRE REQUEST
// EMPLOYEE ONLY
// ==========================================

export const respondHireRequestSchema = z
  .object({
    decision: z.enum(HIRE_REQUEST_DECISIONS),
  })
  .strict();

// ==========================================
// HIRE REQUEST ROUTE PARAMS
// ==========================================

export const hireRequestParamsSchema = z.object({
  id: z.string().uuid("Invalid hire request ID"),
});

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type CreateHireRequestInput = z.infer<typeof createHireRequestSchema>;

export type RespondHireRequestInput = z.infer<typeof respondHireRequestSchema>;

export type HireRequestDecision = (typeof HIRE_REQUEST_DECISIONS)[number];

export type HireRequestParams = z.infer<typeof hireRequestParamsSchema>;
