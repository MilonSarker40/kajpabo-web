import { z } from "zod";

// ==========================================
// CLIENT-ALLOWED APPLICATION STATUSES
// ==========================================

const clientUpdatableStatuses = [
  "REVIEWING",
  "SHORTLISTED",
  "INTERVIEW",
  "ACCEPTED",
  "REJECTED",
] as const;

// ==========================================
// RESUME URL VALIDATION
// OPTIONAL
// Supports relative upload paths and URLs
// ==========================================

const resumeUrlSchema = z
  .string()
  .trim()
  .min(1, "Resume URL cannot be empty")
  .max(2048, "Resume URL is too long")
  .refine(
    (value) => {
      // Allow relative uploaded resume paths.
      const relativePathPattern =
        /^\/uploads\/(?:resumes|application-resumes)\/[a-zA-Z0-9._-]+\.(?:pdf|doc|docx)$/i;

      if (relativePathPattern.test(value)) {
        return true;
      }

      // Allow valid absolute HTTP/HTTPS URLs.
      try {
        const url = new URL(value);

        return (
          (url.protocol === "http:" || url.protocol === "https:") &&
          Boolean(url.hostname)
        );
      } catch {
        return false;
      }
    },
    {
      message: "Invalid resume URL or file path",
    },
  );

// ==========================================
// CREATE APPLICATION SCHEMA
// EMPLOYEE ONLY
// ==========================================

export const createApplicationSchema = z
  .object({
    // Job ID
    jobId: z.string().uuid("Invalid job ID"),

    // Application cover letter
    coverLetter: z
      .string()
      .trim()
      .min(20, "Cover letter must be at least 20 characters")
      .max(5000, "Cover letter cannot exceed 5000 characters"),

    // Optional employee resume
    resumeUrl: resumeUrlSchema.optional(),
  })
  .strict();

// ==========================================
// UPDATE APPLICATION STATUS SCHEMA
// CLIENT ONLY
// ==========================================

export const updateApplicationStatusSchema = z
  .object({
    status: z.enum(clientUpdatableStatuses, {
      error: "Invalid application status",
    }),
  })
  .strict();

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationStatusInput = z.infer<
  typeof updateApplicationStatusSchema
>;
