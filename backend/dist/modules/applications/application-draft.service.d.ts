import { Prisma } from "@prisma/client";
import type { SaveApplicationDraftInput } from "./application-draft.validation";
export declare function getApplicationDraft(employeeId: string, jobId: string): Promise<{
    createdAt: Date;
    currentStep: number;
    employeeId: string;
    formData: Prisma.JsonValue;
    id: string;
    jobId: string;
    updatedAt: Date;
} | null>;
export declare function saveApplicationDraft(employeeId: string, jobId: string, input: SaveApplicationDraftInput): Promise<{
    createdAt: Date;
    currentStep: number;
    employeeId: string;
    formData: Prisma.JsonValue;
    id: string;
    jobId: string;
    updatedAt: Date;
}>;
export declare function deleteApplicationDraft(employeeId: string, jobId: string): Promise<{
    deleted: boolean;
}>;
