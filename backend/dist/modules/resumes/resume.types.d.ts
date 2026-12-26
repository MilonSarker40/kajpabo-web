import type { Request } from "express";
export interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
        role: "ADMIN" | "CLIENT" | "EMPLOYEE";
    };
}
export interface CreateResumeInput {
    title: string;
}
