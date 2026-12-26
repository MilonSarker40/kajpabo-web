import type { Request, Response, NextFunction } from "express";
export type UserRole = "ADMIN" | "CLIENT" | "EMPLOYEE";
export interface AuthenticatedRequest extends Request {
    user?: {
        id: string;
        role: UserRole;
    };
}
export declare function authenticate(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function requireRole(req: AuthenticatedRequest, role: UserRole): AuthenticatedRequest["user"];
export declare function requireAnyRole(req: AuthenticatedRequest, roles: UserRole[]): AuthenticatedRequest["user"];
