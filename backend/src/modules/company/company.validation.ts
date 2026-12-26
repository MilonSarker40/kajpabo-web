import { z } from "zod";

// ==========================================
// OPTIONAL TEXT VALIDATION
// ==========================================

const optionalText = (maxLength: number) =>
  z.preprocess(
    (value) => {
      if (typeof value === "string" && value.trim() === "") {
        return null;
      }

      return value;
    },
    z
      .string()
      .trim()
      .max(maxLength, `Maximum ${maxLength} characters allowed`)
      .nullable()
      .optional(),
  );

// ==========================================
// OPTIONAL WEBSITE VALIDATION
// ==========================================

const optionalWebsite = z.preprocess((value) => {
  if (typeof value === "string" && value.trim() === "") {
    return null;
  }

  return value;
}, z.string().trim().url("Please enter a valid website URL").nullable().optional());

// ==========================================
// CREATE COMPANY SCHEMA
// ==========================================

export const createCompanySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Company name must be at least 2 characters")
      .max(150, "Company name cannot exceed 150 characters"),

    description: optionalText(5000),

    website: optionalWebsite,

    industry: optionalText(100),

    size: optionalText(50),

    address: optionalText(255),

    district: optionalText(100),
  })
  .strict();

// ==========================================
// UPDATE COMPANY SCHEMA
// ==========================================

export const updateCompanySchema = createCompanySchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update company profile",
  });

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
