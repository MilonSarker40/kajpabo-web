"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.logoutSchema = exports.refreshSchema = exports.verifyOtpSchema = exports.requestOtpSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_1 = require("zod");
// ==========================================
// BANGLADESH PHONE VALIDATION
// Accepts:
// 01XXXXXXXXX
// +8801XXXXXXXXX
// ==========================================
const phoneSchema = zod_1.z
    .string()
    .trim()
    .transform((value) => value.replace(/[\s()-]/g, ""))
    .transform((value) => {
    if (value.startsWith("+8801")) {
        return value;
    }
    if (value.startsWith("01")) {
        return `+88${value}`;
    }
    return value;
})
    .pipe(zod_1.z.string().regex(/^\+8801[3-9]\d{8}$/, "Invalid Bangladesh phone number"));
// ==========================================
// EMAIL VALIDATION
// ==========================================
const emailSchema = zod_1.z
    .string()
    .trim()
    .toLowerCase()
    .email("Invalid email address")
    .max(254);
// ==========================================
// PASSWORD VALIDATION
// ==========================================
const passwordSchema = zod_1.z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must not exceed 72 characters");
// ==========================================
// REGISTER VALIDATION
// ==========================================
exports.registerSchema = zod_1.z
    .object({
    name: zod_1.z.string().trim().min(2).max(100),
    email: emailSchema,
    phone: phoneSchema,
    role: zod_1.z.enum(["CLIENT", "EMPLOYEE"]),
    password: passwordSchema,
})
    .strict();
// ==========================================
// LOGIN VALIDATION
// EMAIL + PASSWORD
// ==========================================
exports.loginSchema = zod_1.z
    .object({
    email: emailSchema,
    password: zod_1.z.string().min(1).max(72),
})
    .strict();
// ==========================================
// REQUEST / RESEND OTP
// ==========================================
exports.requestOtpSchema = zod_1.z
    .object({
    phone: phoneSchema,
})
    .strict();
// ==========================================
// VERIFY REGISTRATION OTP
// ==========================================
exports.verifyOtpSchema = zod_1.z
    .object({
    phone: phoneSchema,
    code: zod_1.z.string().regex(/^\d{6}$/, "OTP must contain 6 digits"),
})
    .strict();
// ==========================================
// REFRESH TOKEN VALIDATION
// ==========================================
exports.refreshSchema = zod_1.z
    .object({
    refreshToken: zod_1.z.string().min(32).max(256),
})
    .strict();
// ==========================================
// LOGOUT VALIDATION
// ==========================================
exports.logoutSchema = exports.refreshSchema;
//# sourceMappingURL=auth.validation.js.map