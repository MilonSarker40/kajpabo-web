import { z } from "zod";

export const createJobCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(100, "Category name cannot exceed 100 characters"),
});

export const updateJobCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),

    isActive: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type CreateJobCategoryInput = z.infer<typeof createJobCategorySchema>;

export type UpdateJobCategoryInput = z.infer<typeof updateJobCategorySchema>;
