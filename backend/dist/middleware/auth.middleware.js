"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.requireRole = requireRole;
exports.requireAnyRole = requireAnyRole;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
const api_error_1 = require("../utils/api-error");
// ==========================================
// GET ACCESS TOKEN
// Cookie first, Bearer fallback
// ==========================================
function getAccessToken(req) {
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
function clearAccessCookie(res) {
    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: env_1.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
    });
}
// ==========================================
// SEND UNAUTHORIZED RESPONSE
// ==========================================
function unauthorized(res, message) {
    clearAccessCookie(res);
    res.status(401).json({
        success: false,
        message,
    });
}
// ==========================================
// AUTHENTICATE MIDDLEWARE
// ==========================================
async function authenticate(req, res, next) {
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
        const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_ACCESS_SECRET, {
            algorithms: ["HS256"],
        });
        if (typeof decoded === "string" ||
            typeof decoded.sub !== "string" ||
            !decoded.sub) {
            unauthorized(res, "Invalid authentication token");
            return;
        }
        const payload = decoded;
        // ======================================
        // FETCH USER FROM DATABASE
        // ======================================
        const user = await prisma_1.prisma.user.findUnique({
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
        const validRoles = ["ADMIN", "CLIENT", "EMPLOYEE"];
        if (!validRoles.includes(user.role)) {
            unauthorized(res, "Invalid user role");
            return;
        }
        // ======================================
        // SET AUTHENTICATED USER
        // ======================================
        req.user = {
            id: user.id,
            role: user.role,
        };
        // ======================================
        // NEXT MIDDLEWARE
        // ======================================
        next();
    }
    catch (error) {
        // ======================================
        // JWT ERRORS
        // ======================================
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError ||
            error instanceof jsonwebtoken_1.default.JsonWebTokenError ||
            error instanceof jsonwebtoken_1.default.NotBeforeError) {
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
function requireRole(req, role) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    if (req.user.role !== role) {
        throw new api_error_1.ApiError(403, "You do not have permission");
    }
    return req.user;
}
// ==========================================
// REQUIRE ANY ROLE
// ==========================================
function requireAnyRole(req, roles) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    if (!roles.includes(req.user.role)) {
        throw new api_error_1.ApiError(403, "You do not have permission");
    }
    return req.user;
}
//# sourceMappingURL=auth.middleware.js.map