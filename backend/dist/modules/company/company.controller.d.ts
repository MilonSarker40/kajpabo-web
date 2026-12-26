import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../middleware/auth.middleware";
/**
 * GET MY COMPANY
 */
export declare function getMyCompanyController(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void>;
/**
 * CREATE COMPANY
 */
export declare function createCompanyController(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void>;
/**
 * UPDATE COMPANY
 */
export declare function updateCompanyController(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void>;
/**
 * UPLOAD COMPANY LOGO
 */
export declare function uploadCompanyLogoController(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void>;
/**
 * DELETE COMPANY LOGO
 */
export declare function deleteCompanyLogoController(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void>;
