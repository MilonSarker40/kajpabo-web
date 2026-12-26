import type { Request, Response, NextFunction } from "express";

export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Check authentication
  if (!req.user?.id) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  // Check admin role
  if (req.user.role !== "ADMIN") {
    res.status(403).json({
      success: false,
      message: "Admin access required",
    });
    return;
  }

  next();
}
