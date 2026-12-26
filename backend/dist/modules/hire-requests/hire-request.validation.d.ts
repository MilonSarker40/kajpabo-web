import { z } from "zod";
export declare const createHireRequestSchema: z.ZodObject<{
    skillServiceId: z.ZodString;
    title: z.ZodString;
    description: z.ZodString;
    budget: z.ZodOptional<z.ZodCoercedNumber<unknown>>;
    deadline: z.ZodOptional<z.ZodCoercedDate<unknown>>;
}, z.core.$strict>;
export declare const respondHireRequestSchema: z.ZodObject<{
    decision: z.ZodEnum<{
        ACCEPTED: "ACCEPTED";
        REJECTED: "REJECTED";
    }>;
}, z.core.$strict>;
export type CreateHireRequestInput = z.infer<typeof createHireRequestSchema>;
export type RespondHireRequestInput = z.infer<typeof respondHireRequestSchema>;
