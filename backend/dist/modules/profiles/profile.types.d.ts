import type { Request } from "express";
export interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
        role: "ADMIN" | "CLIENT" | "EMPLOYEE";
    };
}
export interface UpdateProfileInput {
    headline?: string | null;
    summary?: string | null;
    dateOfBirth?: Date | null;
    district?: string | null;
    address?: string | null;
    skills?: string[];
    education?: unknown;
    experience?: unknown;
    portfolioUrl?: string | null;
    availability?: string | null;
    draftData?: Record<string, unknown> | null;
    completedSteps?: number;
}
export interface ProfileProgressInput {
    completedSteps: number;
}
