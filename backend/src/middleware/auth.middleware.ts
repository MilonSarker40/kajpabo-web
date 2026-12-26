import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { ApiError } from "../utils/api-error";

// ==========================================
// USER ROLES
// ==========================================

export type UserRole = "ADMIN" | "CLIENT" | "EMPLOYEE";

// ==========================================
// AUTHENTICATED REQUEST TYPE
// ==========================================

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
  };
}

// ==========================================
// GET ACCESS TOKEN
// Cookie first, Bearer fallback
// ==========================================

function getAccessToken(req: Request): string | null {
  // 1. HttpOnly Cookie
  const cookieToken = req.cookies?.accessToken;

  if (typeof cookieToken === "string" && cookieToken.trim()) {
    return cookieToken.trim();
  }

  // 2. Authorization Bearer Token
  const authorization = req.headers.authorization;

  if (authorization?.startsWith("Bearer ")) {
    const token = authorization.slice(7).trim();

    return token || null;
  }

  return null;
}

// ==========================================
// CLEAR ACCESS COOKIE
// ==========================================

function clearAccessCookie(res: Response): void {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}

// ==========================================
// SEND UNAUTHORIZED RESPONSE
// ==========================================

function unauthorized(res: Response, message: string): void {
  clearAccessCookie(res);

  res.status(401).json({
    success: false,
    message,
  });
}

// ==========================================
// AUTHENTICATE MIDDLEWARE
// ==========================================

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // ======================================
    // GET ACCESS TOKEN
    // ======================================

    const token = getAccessToken(req);

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });

      return;
    }

    // ======================================
    // VERIFY JWT
    // ======================================

    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.sub !== "string" ||
      !decoded.sub
    ) {
      unauthorized(res, "Invalid authentication token");

      return;
    }

    const payload = decoded as JwtPayload;

    // ======================================
    // FETCH USER FROM DATABASE
    // ======================================

    const user = await prisma.user.findUnique({
      where: {
        id: payload.sub,
      },

      select: {
        id: true,
        role: true,
        status: true,
        phoneVerified: true,
      },
    });

    // ======================================
    // CHECK USER EXISTS
    // ======================================

    if (!user) {
      unauthorized(res, "User account not found");

      return;
    }

    // ======================================
    // CHECK ACCOUNT STATUS
    // ======================================

    if (user.status !== "ACTIVE" || !user.phoneVerified) {
      unauthorized(res, "User account is not active or verified");

      return;
    }

    // ======================================
    // CHECK VALID USER ROLE
    // ======================================

    const validRoles: UserRole[] = ["ADMIN", "CLIENT", "EMPLOYEE"];

    if (!validRoles.includes(user.role as UserRole)) {
      unauthorized(res, "Invalid user role");

      return;
    }

    // ======================================
    // SET AUTHENTICATED USER
    // ======================================

    (req as AuthenticatedRequest).user = {
      id: user.id,
      role: user.role as UserRole,
    };

    // ======================================
    // NEXT MIDDLEWARE
    // ======================================

    next();
  } catch (error) {
    // ======================================
    // JWT ERRORS
    // ======================================

    if (
      error instanceof jwt.TokenExpiredError ||
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      unauthorized(res, "Invalid or expired authentication token");

      return;
    }

    // Database or unexpected errors
    next(error);
  }
}

// ==========================================
// REQUIRE ROLE
// ==========================================

export function requireRole(
  req: AuthenticatedRequest,
  role: UserRole,
): AuthenticatedRequest["user"] {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (req.user.role !== role) {
    throw new ApiError(403, "You do not have permission");
  }

  return req.user;
}

// ==========================================
// REQUIRE ANY ROLE
// ==========================================

export function requireAnyRole(
  req: AuthenticatedRequest,
  roles: UserRole[],
): AuthenticatedRequest["user"] {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (!roles.includes(req.user.role)) {
    throw new ApiError(403, "You do not have permission");
  }

  return req.user;
}
