import type { Request, Response } from "express";
export declare function apply(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function listMine(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function listForJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function updateStatus(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function withdraw(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function getDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function saveDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function deleteDraft(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
