import { z } from "zod";
export declare const createJobCategorySchema: z.ZodObject<{
    name: z.ZodString;
}, z.core.$strip>;
export declare const updateJobCategorySchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    isActive: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export type CreateJobCategoryInput = z.infer<typeof createJobCategorySchema>;
export type UpdateJobCategoryInput = z.infer<typeof updateJobCategorySchema>;
