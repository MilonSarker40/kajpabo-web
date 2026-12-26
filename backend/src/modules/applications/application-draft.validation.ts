import { z } from "zod";

export const saveApplicationDraftSchema = z
  .object({
    currentStep: z
      .number()
      .int("Current step must be an integer")
      .min(1, "Current step must be at least 1")
      .max(5, "Current step cannot exceed 5"),

    formData: z.record(z.string(), z.unknown()),
  })
  .strict();

export type SaveApplicationDraftInput = z.infer<
  typeof saveApplicationDraftSchema
>;
