import { z } from "zod";
export declare const createProjectSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    category: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    skills: z.ZodDefault<z.ZodArray<z.ZodString>>;
    budgetMin: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    budgetMax: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    deadline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const updateProjectSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
    skills: z.ZodOptional<z.ZodDefault<z.ZodArray<z.ZodString>>>;
    budgetMin: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    budgetMax: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    deadline: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
}, z.core.$strict>;
export declare const projectSearchSchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const createProposalSchema: z.ZodObject<{
    coverLetter: z.ZodString;
    bidAmount: z.ZodNumber;
    deliveryDays: z.ZodNumber;
}, z.core.$strict>;
export declare const updateProposalSchema: z.ZodObject<{
    status: z.ZodEnum<{
        ACCEPTED: "ACCEPTED";
        REJECTED: "REJECTED";
    }>;
}, z.core.$strict>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectSearchInput = z.infer<typeof projectSearchSchema>;
export type CreateProposalInput = z.infer<typeof createProposalSchema>;
export type UpdateProposalInput = z.infer<typeof updateProposalSchema>;
