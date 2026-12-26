import { z } from "zod";
export declare const createResumeSchema: z.ZodObject<{
    title: z.ZodString;
}, z.core.$strip>;
export declare const resumeIdSchema: z.ZodObject<{
    id: z.ZodString;
}, z.core.$strip>;
export type CreateResumeDto = z.infer<typeof createResumeSchema>;
