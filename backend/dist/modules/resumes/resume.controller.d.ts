import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./resume.types";
export declare const uploadResumeController: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getMyResumesController: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const setDefaultResumeController: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const deleteResumeController: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
