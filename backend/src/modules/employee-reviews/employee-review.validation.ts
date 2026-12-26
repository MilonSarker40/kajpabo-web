import { z } from "zod";

// ==========================================
// CONSTANTS
// ==========================================

const MIN_RATING = 1;
const MAX_RATING = 5;

const MAX_COMMENT_LENGTH = 1000;

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

// ==========================================
// RATING SCHEMA
// ==========================================

const ratingSchema = z
  .number()
  .int("Rating must be a whole number")
  .min(MIN_RATING, "Rating must be at least 1")
  .max(MAX_RATING, "Rating cannot exceed 5");

// ==========================================
// COMMENT SCHEMA
// ==========================================

const commentSchema = z
  .string()
  .trim()
  .max(
    MAX_COMMENT_LENGTH,
    `Review comment cannot exceed ${MAX_COMMENT_LENGTH} characters`,
  )
  .transform((value) => (value.length > 0 ? value : null))
  .nullable();

// ==========================================
// CREATE EMPLOYEE REVIEW
// ACCESS: CLIENT ONLY
// ==========================================

export const createEmployeeReviewSchema = z
  .object({
    applicationId: z.string().trim().uuid("Invalid application ID"),

    rating: ratingSchema,

    comment: commentSchema.optional(),
  })
  .strict();

// ==========================================
// UPDATE EMPLOYEE REVIEW
// ACCESS: REVIEW OWNER ONLY
// ==========================================

export const updateEmployeeReviewSchema = z
  .object({
    rating: ratingSchema.optional(),

    comment: commentSchema.optional(),
  })
  .strict()
  .refine((data) => data.rating !== undefined || data.comment !== undefined, {
    message: "At least one field must be provided",
  });

// ==========================================
// REVIEW ID PARAMETER
// ==========================================

export const employeeReviewIdParamsSchema = z
  .object({
    id: z.string().trim().uuid("Invalid review ID"),
  })
  .strict();

// ==========================================
// APPLICATION ID PARAMETER
// ==========================================

export const applicationReviewParamsSchema = z
  .object({
    applicationId: z.string().trim().uuid("Invalid application ID"),
  })
  .strict();

// ==========================================
// EMPLOYEE ID PARAMETER
// ==========================================

export const employeeReviewParamsSchema = z
  .object({
    employeeId: z.string().trim().uuid("Invalid employee ID"),
  })
  .strict();

// ==========================================
// PAGINATION HELPER
// ==========================================

const positiveIntegerQuerySchema = z
  .string()
  .regex(/^[1-9]\d*$/, "Must be a positive integer")
  .transform(Number)
  .pipe(z.number().int().positive().max(Number.MAX_SAFE_INTEGER));

// ==========================================
// EMPLOYEE REVIEW LIST QUERY
// ==========================================

export const employeeReviewQuerySchema = z
  .object({
    page: positiveIntegerQuerySchema.default(DEFAULT_PAGE),

    limit: positiveIntegerQuerySchema
      .pipe(z.number().max(MAX_LIMIT, `Maximum ${MAX_LIMIT} reviews per page`))
      .default(DEFAULT_LIMIT),
  })
  .strict();

// ==========================================
// TYPESCRIPT INPUT TYPES
// ==========================================

export type CreateEmployeeReviewInput = z.infer<
  typeof createEmployeeReviewSchema
>;
export type UpdateEmployeeReviewInput = z.infer<
  typeof updateEmployeeReviewSchema
>;
export type EmployeeReviewIdParams = z.infer<
  typeof employeeReviewIdParamsSchema
>;
export type ApplicationReviewParams = z.infer<
  typeof applicationReviewParamsSchema
>;
export type EmployeeReviewParams = z.infer<typeof employeeReviewParamsSchema>;
export type EmployeeReviewQuery = z.infer<typeof employeeReviewQuerySchema>;
