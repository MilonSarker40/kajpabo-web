import type { Request, Response, NextFunction, CookieOptions } from "express";

import { env } from "../../config/env";
import * as authService from "./auth.service";

import {
  registerSchema,
  loginSchema,
  requestOtpSchema,
  verifyOtpSchema,
} from "./auth.validation";

// ==========================================
// COOKIE CONFIGURATION
// ==========================================

const isProduction = env.NODE_ENV === "production";

const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax",
  path: "/",
};

// Must match ACCESS_TOKEN_TTL in .env (15m).
const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;

const REFRESH_TOKEN_MAX_AGE = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;

// ==========================================
// SET AUTH COOKIES
// ==========================================

function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
): void {
  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

// ==========================================
// CLEAR AUTH COOKIES
// ==========================================

function clearAuthCookies(res: Response): void {
  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);
}

// ==========================================
// REGISTER
// POST /api/v1/auth/register
// ==========================================

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);

    const result = await authService.register(input);

    const { message, ...data } = result;

    res.status(201).json({
      success: true,
      message: message || "Registration successful. OTP sent to your phone.",
      data,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// LOGIN
// POST /api/v1/auth/login
// ==========================================

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);

    const result = await authService.login(input);

    // Store tokens in HttpOnly cookies.
    setAuthCookies(res, result.accessToken, result.refreshToken);

    // Never expose tokens in JSON response.
    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// REQUEST / RESEND OTP
// POST /api/v1/auth/otp/request
// ==========================================

export async function requestOtp(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = requestOtpSchema.parse(req.body);

    const result = await authService.requestOtp(input);

    const { message, ...data } = result;

    res.status(200).json({
      success: true,
      message: message || "OTP sent successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// VERIFY OTP
// POST /api/v1/auth/otp/verify
// ==========================================

export async function verifyOtp(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const input = verifyOtpSchema.parse(req.body);

    const result = await authService.verifyOtp(input);

    // Store tokens in HttpOnly cookies.
    setAuthCookies(res, result.accessToken, result.refreshToken);

    // Return user only.
    res.status(200).json({
      success: true,
      message: "Phone verified successfully",
      data: {
        user: result.user,
      },
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// REFRESH TOKEN
// POST /api/v1/auth/refresh
// ==========================================

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (
      typeof refreshToken !== "string" ||
      refreshToken.length < 32 ||
      refreshToken.length > 256
    ) {
      clearAuthCookies(res);

      res.status(401).json({
        success: false,
        message: "Refresh token required or invalid",
      });

      return;
    }

    // Verify and rotate refresh token.
    const result = await authService.refreshSession(refreshToken);

    // Set replacement cookies.
    setAuthCookies(res, result.accessToken, result.refreshToken);

    res.status(200).json({
      success: true,
      message: "Token refreshed successfully",
      data: null,
    });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
}

// ==========================================
// LOGOUT
// POST /api/v1/auth/logout
// ==========================================

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (typeof refreshToken === "string" && refreshToken.length > 0) {
      await authService.logoutSession(refreshToken);
    }

    clearAuthCookies(res);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
      data: null,
    });
  } catch (error) {
    // Clear browser cookies even if logout fails.
    clearAuthCookies(res);

    next(error);
  }
}

// ==========================================
// GET CURRENT USER
// GET /api/v1/auth/me
// ==========================================

export async function me(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user?.id) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });

      return;
    }

    const user = await authService.getCurrentUser(req.user.id);

    res.status(200).json({
      success: true,
      message: "Current user fetched successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}
