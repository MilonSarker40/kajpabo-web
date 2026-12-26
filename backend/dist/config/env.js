"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
require("dotenv/config");
const zod_1 = require("zod");
// ==========================================
// ENVIRONMENT VALIDATION SCHEMA
// ==========================================
const envSchema = zod_1.z
    .object({
    // SERVER
    NODE_ENV: zod_1.z
        .enum(["development", "test", "production"])
        .default("development"),
    HOST: zod_1.z.string().trim().default("0.0.0.0"),
    PORT: zod_1.z.coerce.number().int().min(1).max(65535).default(5000),
    // DATABASE
    DATABASE_URL: zod_1.z
        .string()
        .trim()
        .url("DATABASE_URL must be a valid URL")
        .refine((value) => value.startsWith("postgresql://") || value.startsWith("postgres://"), "DATABASE_URL must be a PostgreSQL connection URL"),
    // JWT AUTHENTICATION
    JWT_ACCESS_SECRET: zod_1.z
        .string()
        .min(32, "JWT_ACCESS_SECRET must be at least 32 characters"),
    JWT_REFRESH_SECRET: zod_1.z
        .string()
        .min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
    ACCESS_TOKEN_TTL: zod_1.z
        .string()
        .trim()
        .regex(/^\d+(s|m|h|d|w|y)$/, "ACCESS_TOKEN_TTL must use a valid format, e.g. 15m or 1h")
        .default("15m"),
    REFRESH_TOKEN_TTL_DAYS: zod_1.z.coerce.number().int().positive().default(30),
    // FRONTEND
    FRONTEND_URL: zod_1.z.string().trim().url("FRONTEND_URL must be a valid URL"),
    // OTP
    OTP_TTL_MINUTES: zod_1.z.coerce.number().int().positive().max(30).default(5),
    OTP_MAX_ATTEMPTS: zod_1.z.coerce.number().int().positive().max(10).default(5),
    OTP_RESEND_COOLDOWN_SECONDS: zod_1.z.coerce.number().int().positive().default(60),
    // SMS PROVIDER
    SMS_PROVIDER: zod_1.z.string().trim().default(""),
    SMS_API_KEY: zod_1.z.string().trim().default(""),
})
    .superRefine((data, ctx) => {
    // ======================================
    // JWT SECRET VALIDATION
    // ======================================
    if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
            code: "custom",
            path: ["JWT_REFRESH_SECRET"],
            message: "Access and refresh secrets must be different",
        });
    }
    if (data.NODE_ENV === "production") {
        if (data.JWT_ACCESS_SECRET.toLowerCase().includes("secret") ||
            data.JWT_REFRESH_SECRET.toLowerCase().includes("secret")) {
            ctx.addIssue({
                code: "custom",
                path: ["JWT_ACCESS_SECRET"],
                message: "Use strong, randomly generated production secrets",
            });
        }
        if (data.FRONTEND_URL.startsWith("http://")) {
            ctx.addIssue({
                code: "custom",
                path: ["FRONTEND_URL"],
                message: "Production frontend must use HTTPS",
            });
        }
    }
});
// ==========================================
// PARSE ENVIRONMENT VARIABLES
// ==========================================
const parsedEnv = envSchema.safeParse(process.env);
if (!parsedEnv.success) {
    console.error("Invalid environment variables:");
    console.error(zod_1.z.treeifyError(parsedEnv.error));
    process.exit(1);
}
// ==========================================
// EXPORT ENV
// ==========================================
exports.env = parsedEnv.data;
//# sourceMappingURL=env.js.map