import type { Request, Response } from "express";
export declare function getMe(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function updateMe(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function updateProgress(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function getPublic(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
