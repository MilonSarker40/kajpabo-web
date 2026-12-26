"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.login = login;
exports.requestOtp = requestOtp;
exports.verifyOtp = verifyOtp;
exports.refresh = refresh;
exports.logout = logout;
exports.me = me;
const env_1 = require("../../config/env");
const authService = __importStar(require("./auth.service"));
const auth_validation_1 = require("./auth.validation");
// ==========================================
// COOKIE CONFIGURATION
// ==========================================
const isProduction = env_1.env.NODE_ENV === "production";
const cookieOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
};
// Must match ACCESS_TOKEN_TTL in .env (15m).
const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000;
const REFRESH_TOKEN_MAX_AGE = env_1.env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000;
// ==========================================
// SET AUTH COOKIES
// ==========================================
function setAuthCookies(res, accessToken, refreshToken) {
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
function clearAuthCookies(res) {
    res.clearCookie("accessToken", cookieOptions);
    res.clearCookie("refreshToken", cookieOptions);
}
// ==========================================
// REGISTER
// POST /api/v1/auth/register
// ==========================================
async function register(req, res, next) {
    try {
        const input = auth_validation_1.registerSchema.parse(req.body);
        const result = await authService.register(input);
        const { message, ...data } = result;
        res.status(201).json({
            success: true,
            message: message || "Registration successful. OTP sent to your phone.",
            data,
        });
    }
    catch (error) {
        next(error);
    }
}
// ==========================================
// LOGIN
// POST /api/v1/auth/login
// ==========================================
async function login(req, res, next) {
    try {
        const input = auth_validation_1.loginSchema.parse(req.body);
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
    }
    catch (error) {
        next(error);
    }
}
// ==========================================
// REQUEST / RESEND OTP
// POST /api/v1/auth/otp/request
// ==========================================
async function requestOtp(req, res, next) {
    try {
        const input = auth_validation_1.requestOtpSchema.parse(req.body);
        const result = await authService.requestOtp(input);
        const { message, ...data } = result;
        res.status(200).json({
            success: true,
            message: message || "OTP sent successfully",
            data,
        });
    }
    catch (error) {
        next(error);
    }
}
// ==========================================
// VERIFY OTP
// POST /api/v1/auth/otp/verify
// ==========================================
async function verifyOtp(req, res, next) {
    try {
        const input = auth_validation_1.verifyOtpSchema.parse(req.body);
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
    }
    catch (error) {
        next(error);
    }
}
// ==========================================
// REFRESH TOKEN
// POST /api/v1/auth/refresh
// ==========================================
async function refresh(req, res, next) {
    try {
        const refreshToken = req.cookies?.refreshToken;
        if (typeof refreshToken !== "string" ||
            refreshToken.length < 32 ||
            refreshToken.length > 256) {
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
    }
    catch (error) {
        clearAuthCookies(res);
        next(error);
    }
}
// ==========================================
// LOGOUT
// POST /api/v1/auth/logout
// ==========================================
async function logout(req, res, next) {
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
    }
    catch (error) {
        // Clear browser cookies even if logout fails.
        clearAuthCookies(res);
        next(error);
    }
}
// ==========================================
// GET CURRENT USER
// GET /api/v1/auth/me
// ==========================================
async function me(req, res, next) {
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
    }
    catch (error) {
        next(error);
    }
}
//# sourceMappingURL=auth.controller.js.map