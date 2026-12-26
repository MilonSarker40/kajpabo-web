import type { Request, Response } from "express";
export declare function getActiveCategories(_req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function getAllCategories(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function createCategory(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function updateCategory(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
export declare function deleteCategory(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
