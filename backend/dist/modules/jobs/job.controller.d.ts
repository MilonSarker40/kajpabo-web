import type { Request, Response } from "express";
export declare function listJobs(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function getJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function createJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function updateJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function submitJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function closeJob(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function listMine(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
