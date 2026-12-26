import type { Request, Response, NextFunction, RequestHandler } from "express";

// ==========================================
// ASYNC CONTROLLER TYPE
// ==========================================
type AsyncController = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<unknown>;

// ==========================================
// ASYNC REQUEST HANDLER
// ==========================================
export const asyncHandler = (fn: AsyncController): RequestHandler => {
  return (req, res, next): void => {
    void Promise.resolve()
      .then(() => fn(req, res, next))
      .catch(next);
  };
};
