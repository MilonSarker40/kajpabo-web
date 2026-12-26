import { z } from "zod";
export declare const createJobSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodString;
    category: z.ZodString;
    employmentType: z.ZodEnum<{
        FULL_TIME: 'FULL_TIME';
        PART_TIME: 'PART_TIME';
        CONTRACT: 'CONTRACT';
        INTERNSHIP: 'INTERNSHIP';
        REMOTE: 'REMOTE';
        FREELANCE: 'FREELANCE';
    }>;
    district: z.ZodOptional<z.ZodString>;
    salaryMin: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    salaryMax: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    applicationDeadline: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const updateJobSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    employmentType: z.ZodOptional<z.ZodEnum<{
        FULL_TIME: 'FULL_TIME';
        PART_TIME: 'PART_TIME';
        CONTRACT: 'CONTRACT';
        INTERNSHIP: 'INTERNSHIP';
        REMOTE: 'REMOTE';
        FREELANCE: 'FREELANCE';
    }>>;
    district: z.ZodOptional<z.ZodOptional<z.ZodString>>;
    salaryMin: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    salaryMax: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodNumber>>>;
    applicationDeadline: z.ZodOptional<z.ZodOptional<z.ZodNullable<z.ZodString>>>;
}, z.core.$strict>;
export declare const jobSearchSchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    category: z.ZodOptional<z.ZodString>;
    district: z.ZodOptional<z.ZodString>;
    employmentType: z.ZodOptional<z.ZodEnum<{
        FULL_TIME: 'FULL_TIME';
        PART_TIME: 'PART_TIME';
        CONTRACT: 'CONTRACT';
        INTERNSHIP: 'INTERNSHIP';
        REMOTE: 'REMOTE';
        FREELANCE: 'FREELANCE';
    }>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export type CreateJobInput = z.infer<typeof createJobSchema>;
export type UpdateJobInput = z.infer<typeof updateJobSchema>;
export type JobSearchInput = z.infer<typeof jobSearchSchema>;
