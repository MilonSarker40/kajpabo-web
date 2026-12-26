import { z } from "zod";
export declare const createApplicationSchema: z.ZodObject<{
    jobId: z.ZodString;
    coverLetter: z.ZodString;
    resumeUrl: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const updateApplicationStatusSchema: z.ZodObject<{
    status: z.ZodEnum<{
        ACCEPTED: "ACCEPTED";
        INTERVIEW: "INTERVIEW";
        REJECTED: "REJECTED";
        REVIEWING: "REVIEWING";
        SHORTLISTED: "SHORTLISTED";
    }>;
}, z.core.$strict>;
export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationStatusInput = z.infer<typeof updateApplicationStatusSchema>;
