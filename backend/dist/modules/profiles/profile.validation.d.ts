import { z } from "zod";
export declare const updateProfileSchema: z.ZodObject<{
    headline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    dateOfBirth: z.ZodOptional<z.ZodNullable<z.ZodPipe<z.ZodString, z.ZodTransform<Date, string>>>>;
    district: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    address: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    skills: z.ZodOptional<z.ZodArray<z.ZodString>>;
    education: z.ZodOptional<z.ZodUnknown>;
    experience: z.ZodOptional<z.ZodUnknown>;
    portfolioUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    availability: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    draftData: z.ZodOptional<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    completedSteps: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export declare const profileProgressSchema: z.ZodObject<{
    completedSteps: z.ZodNumber;
}, z.core.$strict>;
export declare const publicProfileParamsSchema: z.ZodObject<{
    userId: z.ZodString;
}, z.core.$strip>;
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type ProfileProgressDto = z.infer<typeof profileProgressSchema>;
