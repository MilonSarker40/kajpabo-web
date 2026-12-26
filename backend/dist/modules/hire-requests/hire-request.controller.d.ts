import type { Request, Response } from "express";
export declare function create(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function mine(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function respond(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function cancel(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
