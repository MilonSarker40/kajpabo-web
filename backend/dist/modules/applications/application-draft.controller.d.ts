import type { Request, Response } from "express";
export declare function getDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function saveDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function deleteDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
