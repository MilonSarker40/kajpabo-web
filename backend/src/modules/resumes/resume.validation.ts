import { z } from "zod";

// ==========================================
// CREATE RESUME VALIDATION
// ==========================================

export const createResumeSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Resume title must be at least 2 characters")
    .max(100, "Resume title cannot exceed 100 characters"),

  cvId: z.string().uuid("Invalid CV ID").optional(),
});

// ==========================================
// RESUME ID VALIDATION
// ==========================================

export const resumeIdSchema = z.object({
  id: z.string().uuid("Invalid resume ID"),
});

// ==========================================
// TYPES
// ==========================================

export type CreateResumeDto = z.infer<typeof createResumeSchema>;
export type ResumeIdDto = z.infer<typeof resumeIdSchema>;
