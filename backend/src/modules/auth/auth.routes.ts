import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";

import rateLimit from "express-rate-limit";

import { authenticate } from "../../middleware/auth.middleware";

import * as authController from "./auth.controller";

// ==========================================
// AUTH ROUTER
// ==========================================

const router = Router();

// ==========================================
// RATE LIMIT CONFIGURATION
// ==========================================

const RATE_LIMIT_WINDOW = 15 * 60 * 1000;

// ==========================================
// REGISTER LIMITER
// ==========================================

const registerLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many registration attempts. Please try again later.",
  },
});

// ==========================================
// LOGIN LIMITER
// ==========================================

const loginLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

// ==========================================
// OTP REQUEST LIMITER
// ==========================================

const otpRequestLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many OTP requests. Please try again later.",
  },
});

// ==========================================
// OTP VERIFY LIMITER
// ==========================================

const otpVerifyLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many OTP verification attempts. Please try again later.",
  },
});

// ==========================================
// REFRESH TOKEN LIMITER
// ==========================================

const refreshLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 30,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many refresh requests. Please try again later.",
  },
});

// ==========================================
// LOGOUT LIMITER
// ==========================================

const logoutLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW,

  limit: 20,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "Too many logout requests. Please try again later.",
  },
});

// ==========================================
// DISABLE AUTH RESPONSE CACHING
// ==========================================

function noStore(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader("Cache-Control", "no-store");

  next();
}

// ==========================================
// GUEST-FRIENDLY SESSION MIDDLEWARE
// ONLY FOR GET /auth/session
// ==========================================

function checkOptionalSession(req: Request, res: Response, next: NextFunction) {
  const accessToken = req.cookies?.accessToken;

  const refreshToken = req.cookies?.refreshToken;

  const authorization = req.headers.authorization;

  const hasAccessToken =
    typeof accessToken === "string" && accessToken.trim().length > 0;

  const hasRefreshToken =
    typeof refreshToken === "string" && refreshToken.trim().length > 0;

  const hasAuthorizationHeader =
    typeof authorization === "string" && authorization.trim().length > 0;

  // ========================================
  // GUEST USER
  // ========================================

  if (!hasAccessToken && !hasRefreshToken && !hasAuthorizationHeader) {
    res.status(200).json({
      success: true,

      message: "Guest session",

      data: {
        user: null,
      },
    });

    return;
  }

  // ========================================
  // AUTHENTICATED SESSION
  // ========================================

  // Existing authentication middleware validates
  // the supplied access token.

  // If only a refresh token exists, authentication
  // can return 401 so the frontend refreshes it.

  return authenticate(req, res, next);
}

// ==========================================
// AUTH ROUTES
// Base URL: /api/v1/auth
// ==========================================

// ==========================================
// REGISTER
// POST /api/v1/auth/register
// ==========================================

router.post("/register", registerLimiter, authController.register);

// ==========================================
// LOGIN
// POST /api/v1/auth/login
// ==========================================

router.post("/login", noStore, loginLimiter, authController.login);

// ==========================================
// CHECK CURRENT SESSION
// GET /api/v1/auth/session
// ACCESS: PUBLIC
// ==========================================

router.get("/session", noStore, checkOptionalSession, authController.me);

// ==========================================
// CURRENT AUTHENTICATED USER
// GET /api/v1/auth/me
// ACCESS: AUTHENTICATED ONLY
// ==========================================

router.get("/me", noStore, authenticate, authController.me);

// ==========================================
// REQUEST / RESEND OTP
// POST /api/v1/auth/otp/request
// ==========================================

router.post("/otp/request", otpRequestLimiter, authController.requestOtp);

// ==========================================
// VERIFY OTP
// POST /api/v1/auth/otp/verify
// ==========================================

router.post("/otp/verify", noStore, otpVerifyLimiter, authController.verifyOtp);

// ==========================================
// REFRESH ACCESS TOKEN
// POST /api/v1/auth/refresh
// ==========================================

router.post("/refresh", noStore, refreshLimiter, authController.refresh);

// ==========================================
// LOGOUT
// POST /api/v1/auth/logout
// ==========================================

router.post("/logout", noStore, logoutLimiter, authController.logout);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
