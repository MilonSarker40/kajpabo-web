import { z } from "zod";

// ==========================================
// BANGLADESH PHONE VALIDATION
// Accepts:
// 01XXXXXXXXX
// +8801XXXXXXXXX
// ==========================================

const phoneSchema = z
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
  .pipe(
    z.string().regex(/^\+8801[3-9]\d{8}$/, "Invalid Bangladesh phone number"),
  );

// ==========================================
// EMAIL VALIDATION
// ==========================================

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address")
  .max(254);

// ==========================================
// PASSWORD VALIDATION
// ==========================================

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must not exceed 72 characters");

// ==========================================
// REGISTER VALIDATION
// ==========================================

export const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: emailSchema,
    phone: phoneSchema,
    role: z.enum(["CLIENT", "EMPLOYEE"]),
    password: passwordSchema,
  })
  .strict();

// ==========================================
// LOGIN VALIDATION
// EMAIL + PASSWORD
// ==========================================

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1).max(72),
  })
  .strict();

// ==========================================
// REQUEST / RESEND OTP
// ==========================================

export const requestOtpSchema = z
  .object({
    phone: phoneSchema,
  })
  .strict();

// ==========================================
// VERIFY REGISTRATION OTP
// ==========================================

export const verifyOtpSchema = z
  .object({
    phone: phoneSchema,
    code: z.string().regex(/^\d{6}$/, "OTP must contain 6 digits"),
  })
  .strict();

// ==========================================
// REFRESH TOKEN VALIDATION
// ==========================================

export const refreshSchema = z
  .object({
    refreshToken: z.string().min(32).max(256),
  })
  .strict();

// ==========================================
// LOGOUT VALIDATION
// ==========================================

export const logoutSchema = refreshSchema;

// ==========================================
// TYPES
// ==========================================

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
export type LogoutInput = z.infer<typeof logoutSchema>;
