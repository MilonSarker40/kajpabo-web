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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const authController = __importStar(require("./auth.controller"));
const router = (0, express_1.Router)();
// ==========================================
// RATE LIMIT CONFIGURATION
// ==========================================
const RATE_LIMIT_WINDOW = 15 * 60 * 1000;
// ==========================================
// REGISTER LIMITER
// ==========================================
const registerLimiter = (0, express_rate_limit_1.default)({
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
const loginLimiter = (0, express_rate_limit_1.default)({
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
const otpRequestLimiter = (0, express_rate_limit_1.default)({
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
const otpVerifyLimiter = (0, express_rate_limit_1.default)({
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
const refreshLimiter = (0, express_rate_limit_1.default)({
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
const logoutLimiter = (0, express_rate_limit_1.default)({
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
// AUTH ROUTES
// Base URL: /api/v1/auth
// ==========================================
// REGISTER
// POST /api/v1/auth/register
router.post("/register", registerLimiter, authController.register);
// LOGIN
// POST /api/v1/auth/login
router.post("/login", loginLimiter, authController.login);
// CURRENT AUTHENTICATED USER
// GET /api/v1/auth/me
router.get("/me", auth_middleware_1.authenticate, authController.me);
// REQUEST / RESEND OTP
// POST /api/v1/auth/otp/request
router.post("/otp/request", otpRequestLimiter, authController.requestOtp);
// VERIFY OTP
// POST /api/v1/auth/otp/verify
router.post("/otp/verify", otpVerifyLimiter, authController.verifyOtp);
// REFRESH ACCESS TOKEN
// POST /api/v1/auth/refresh
router.post("/refresh", refreshLimiter, authController.refresh);
// LOGOUT
// POST /api/v1/auth/logout
router.post("/logout", logoutLimiter, authController.logout);
// ==========================================
// EXPORT ROUTER
// ==========================================
exports.default = router;
//# sourceMappingURL=auth.routes.js.map