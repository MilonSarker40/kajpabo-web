import { z } from "zod";
export declare const saveApplicationDraftSchema: z.ZodObject<{
    currentStep: z.ZodNumber;
    formData: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, z.core.$strict>;
export type SaveApplicationDraftInput = z.infer<typeof saveApplicationDraftSchema>;
