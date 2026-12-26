import type { Request } from "express";

// ==========================================
// AUTHENTICATED REQUEST
// ==========================================

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: "ADMIN" | "CLIENT" | "EMPLOYEE";
  };
}

// ==========================================
// CREATE RESUME INPUT
// ==========================================

export interface CreateResumeInput {
  title: string;
  cvId?: string;
}
