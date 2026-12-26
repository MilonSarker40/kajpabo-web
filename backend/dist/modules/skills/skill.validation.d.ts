import { z } from "zod";
export declare const createSkillSchema: z.ZodObject<{
    title: z.ZodString;
    category: z.ZodString;
    description: z.ZodString;
    skills: z.ZodArray<z.ZodString>;
    experience: z.ZodOptional<z.ZodString>;
    hourlyRate: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    currency: z.ZodDefault<z.ZodString>;
    availability: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const updateSkillSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    skills: z.ZodOptional<z.ZodArray<z.ZodString>>;
    experience: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    hourlyRate: z.ZodOptional<z.ZodOptional<z.ZodCoercedNumber<unknown>>>;
    currency: z.ZodOptional<z.ZodDefault<z.ZodString>>;
    availability: z.ZodOptional<z.ZodOptional<z.ZodString>>;
}, z.core.$strip>;
export declare const skillQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    q: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
