"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = register;
exports.requestOtp = requestOtp;
exports.verifyOtp = verifyOtp;
exports.login = login;
exports.refreshSession = refreshSession;
exports.logoutSession = logoutSession;
exports.getCurrentUser = getCurrentUser;
const node_crypto_1 = require("node:crypto");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const client_1 = require("@prisma/client");
const prisma_1 = require("../../config/prisma");
const env_1 = require("../../config/env");
const otp_delivery_service_1 = require("../../services/otp-delivery.service");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// HELPERS
// ==========================================
const hash = (value) => (0, node_crypto_1.createHash)("sha256").update(value).digest("hex");
const otpExpiryMinutes = env_1.env.OTP_TTL_MINUTES;
const maxAttempts = env_1.env.OTP_MAX_ATTEMPTS;
const cooldownSeconds = env_1.env.OTP_RESEND_COOLDOWN_SECONDS;
const refreshDays = env_1.env.REFRESH_TOKEN_TTL_DAYS;
const DAY_IN_MS = 24 * 60 * 60 * 1000;
function isUniqueConstraintError(error) {
    return (error instanceof client_1.Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002");
}
// ==========================================
// JWT ACCESS TOKEN
// ==========================================
function createAccessToken(user) {
    return jsonwebtoken_1.default.sign({ role: user.role }, env_1.env.JWT_ACCESS_SECRET, {
        subject: user.id,
        expiresIn: env_1.env.ACCESS_TOKEN_TTL,
    });
}
// ==========================================
// ISSUE ACCESS & REFRESH TOKENS
// ==========================================
async function issueTokens(user) {
    const refreshToken = (0, node_crypto_1.randomBytes)(48).toString("hex");
    await prisma_1.prisma.refreshToken.create({
        data: {
            userId: user.id,
            tokenHash: hash(refreshToken),
            expiresAt: new Date(Date.now() + refreshDays * DAY_IN_MS),
        },
    });
    return {
        accessToken: createAccessToken(user),
        refreshToken,
        tokenType: "Bearer",
    };
}
// ==========================================
// OTP COOLDOWN CHECK
// ==========================================
async function checkOtpCooldown(phone) {
    const recentChallenge = await prisma_1.prisma.otpChallenge.findFirst({
        where: {
            phone,
            purpose: "REGISTER",
            createdAt: {
                gt: new Date(Date.now() - cooldownSeconds * 1000),
            },
        },
        orderBy: {
            createdAt: "desc",
        },
    });
    if (recentChallenge) {
        throw new api_error_1.ApiError(429, "Please wait before requesting another OTP");
    }
}
// ==========================================
// CREATE AND SEND REGISTRATION OTP
// ==========================================
async function createAndSendRegistrationOtp(phone, userId) {
    await checkOtpCooldown(phone);
    const now = new Date();
    const code = (0, node_crypto_1.randomInt)(100000, 1000000).toString();
    const expiresAt = new Date(now.getTime() + otpExpiryMinutes * 60 * 1000);
    // Invalidate previous active OTP challenges.
    await prisma_1.prisma.otpChallenge.updateMany({
        where: {
            phone,
            purpose: "REGISTER",
            consumedAt: null,
        },
        data: {
            consumedAt: now,
        },
    });
    const challenge = await prisma_1.prisma.otpChallenge.create({
        data: {
            phone,
            userId,
            purpose: "REGISTER",
            codeHash: hash(code),
            expiresAt,
        },
    });
    try {
        await (0, otp_delivery_service_1.sendPhoneOtp)(phone, code);
    }
    catch (error) {
        await prisma_1.prisma.otpChallenge.updateMany({
            where: {
                id: challenge.id,
                consumedAt: null,
            },
            data: {
                consumedAt: new Date(),
            },
        });
        console.error("OTP delivery failed:", error);
        throw new api_error_1.ApiError(503, "OTP delivery is currently unavailable");
    }
    return {
        message: "OTP sent successfully",
        expiresInSeconds: otpExpiryMinutes * 60,
    };
}
// ==========================================
// REGISTER
// POST /api/v1/auth/register
// ==========================================
async function register(input) {
    const existingPhone = await prisma_1.prisma.user.findUnique({
        where: {
            phone: input.phone,
        },
    });
    if (existingPhone?.phoneVerified) {
        throw new api_error_1.ApiError(409, "Phone number is already registered");
    }
    if (existingPhone && existingPhone.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "This account is not eligible for registration");
    }
    const existingEmail = await prisma_1.prisma.user.findUnique({
        where: {
            email: input.email,
        },
        select: {
            id: true,
        },
    });
    if (existingEmail && existingEmail.id !== existingPhone?.id) {
        throw new api_error_1.ApiError(409, "Email address is already registered");
    }
    await checkOtpCooldown(input.phone);
    const passwordHash = await bcryptjs_1.default.hash(input.password, 12);
    let userId;
    try {
        if (existingPhone) {
            const user = await prisma_1.prisma.user.update({
                where: {
                    id: existingPhone.id,
                },
                data: {
                    name: input.name,
                    email: input.email,
                    password: passwordHash,
                    role: input.role,
                    emailVerified: false,
                },
            });
            userId = user.id;
        }
        else {
            const user = await prisma_1.prisma.user.create({
                data: {
                    name: input.name,
                    email: input.email,
                    phone: input.phone,
                    password: passwordHash,
                    role: input.role,
                    status: "ACTIVE",
                    phoneVerified: false,
                    emailVerified: false,
                },
            });
            userId = user.id;
        }
    }
    catch (error) {
        if (isUniqueConstraintError(error)) {
            throw new api_error_1.ApiError(409, "Email address or phone number is already registered");
        }
        throw error;
    }
    const otpResult = await createAndSendRegistrationOtp(input.phone, userId);
    return {
        message: "Registration successful. Please verify your phone.",
        expiresInSeconds: otpResult.expiresInSeconds,
    };
}
// ==========================================
// REQUEST OTP
// POST /api/v1/auth/otp/request
// ==========================================
async function requestOtp(input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            phone: input.phone,
        },
    });
    if (!user) {
        throw new api_error_1.ApiError(400, "Unable to resend OTP for this account");
    }
    if (user.phoneVerified) {
        throw new api_error_1.ApiError(409, "Phone number is already verified");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Account is not active");
    }
    return createAndSendRegistrationOtp(user.phone, user.id);
}
// ==========================================
// VERIFY OTP
// POST /api/v1/auth/otp/verify
// ==========================================
async function verifyOtp(input) {
    const now = new Date();
    const challenge = await prisma_1.prisma.otpChallenge.findFirst({
        where: {
            phone: input.phone,
            purpose: "REGISTER",
            consumedAt: null,
        },
        orderBy: {
            createdAt: "desc",
        },
    });
    if (!challenge || challenge.expiresAt <= now || !challenge.userId) {
        throw new api_error_1.ApiError(400, "Invalid or expired OTP");
    }
    if (challenge.attempts >= maxAttempts) {
        throw new api_error_1.ApiError(429, "Maximum OTP attempts exceeded");
    }
    const inputCodeHash = hash(input.code);
    if (challenge.codeHash !== inputCodeHash) {
        const result = await prisma_1.prisma.otpChallenge.updateMany({
            where: {
                id: challenge.id,
                consumedAt: null,
                expiresAt: {
                    gt: now,
                },
                attempts: {
                    lt: maxAttempts,
                },
            },
            data: {
                attempts: {
                    increment: 1,
                },
            },
        });
        if (result.count !== 1) {
            throw new api_error_1.ApiError(429, "Maximum OTP attempts exceeded");
        }
        throw new api_error_1.ApiError(400, "Invalid or expired OTP");
    }
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: challenge.userId,
        },
    });
    if (!user || user.phone !== input.phone) {
        throw new api_error_1.ApiError(400, "Invalid OTP request");
    }
    if (user.phoneVerified) {
        throw new api_error_1.ApiError(409, "Phone number is already verified");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Account is not active");
    }
    // Atomically consume OTP and verify the user.
    const verifiedUser = await prisma_1.prisma.$transaction(async (tx) => {
        const claimed = await tx.otpChallenge.updateMany({
            where: {
                id: challenge.id,
                purpose: "REGISTER",
                consumedAt: null,
                expiresAt: {
                    gt: now,
                },
                attempts: {
                    lt: maxAttempts,
                },
                codeHash: inputCodeHash,
            },
            data: {
                consumedAt: now,
            },
        });
        if (claimed.count !== 1) {
            throw new api_error_1.ApiError(400, "OTP already used or expired");
        }
        const userUpdate = await tx.user.updateMany({
            where: {
                id: user.id,
                phoneVerified: false,
                status: "ACTIVE",
            },
            data: {
                phoneVerified: true,
            },
        });
        if (userUpdate.count !== 1) {
            throw new api_error_1.ApiError(409, "Account verification could not be completed");
        }
        const updatedUser = await tx.user.findUniqueOrThrow({
            where: {
                id: user.id,
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
            },
        });
        if (updatedUser.role === "EMPLOYEE") {
            await tx.profile.upsert({
                where: {
                    userId: updatedUser.id,
                },
                create: {
                    userId: updatedUser.id,
                },
                update: {},
            });
        }
        return updatedUser;
    });
    const tokens = await issueTokens(verifiedUser);
    return {
        user: verifiedUser,
        ...tokens,
    };
}
// ==========================================
// LOGIN
// POST /api/v1/auth/login
// Email + Password
// ==========================================
async function login(input) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            email: input.email,
        },
    });
    if (!user) {
        throw new api_error_1.ApiError(401, "Invalid email or password");
    }
    const passwordMatches = await bcryptjs_1.default.compare(input.password, user.password);
    if (!passwordMatches) {
        throw new api_error_1.ApiError(401, "Invalid email or password");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    if (!user.phoneVerified) {
        throw new api_error_1.ApiError(403, "Please verify your phone before login");
    }
    const userData = {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
    };
    const tokens = await issueTokens(userData);
    return {
        user: userData,
        ...tokens,
    };
}
// ==========================================
// REFRESH SESSION
// POST /api/v1/auth/refresh
// ==========================================
async function refreshSession(rawToken) {
    const tokenHash = hash(rawToken);
    const now = new Date();
    const record = await prisma_1.prisma.refreshToken.findUnique({
        where: {
            tokenHash,
        },
        include: {
            user: true,
        },
    });
    if (!record || record.revokedAt || record.expiresAt <= now) {
        throw new api_error_1.ApiError(401, "Invalid refresh token");
    }
    if (record.user.status !== "ACTIVE" || !record.user.phoneVerified) {
        throw new api_error_1.ApiError(401, "Account is not eligible for token refresh");
    }
    const nextRefreshToken = (0, node_crypto_1.randomBytes)(48).toString("hex");
    const rotated = await prisma_1.prisma.$transaction(async (tx) => {
        // Revoke old token atomically.
        const claimed = await tx.refreshToken.updateMany({
            where: {
                id: record.id,
                revokedAt: null,
                expiresAt: {
                    gt: now,
                },
            },
            data: {
                revokedAt: now,
            },
        });
        if (claimed.count !== 1) {
            throw new api_error_1.ApiError(401, "Refresh token already used");
        }
        // Create replacement refresh token.
        await tx.refreshToken.create({
            data: {
                userId: record.userId,
                tokenHash: hash(nextRefreshToken),
                expiresAt: new Date(now.getTime() + refreshDays * DAY_IN_MS),
            },
        });
        return {
            id: record.user.id,
            role: record.user.role,
        };
    });
    return {
        accessToken: createAccessToken(rotated),
        refreshToken: nextRefreshToken,
        tokenType: "Bearer",
    };
}
// ==========================================
// LOGOUT SESSION
// POST /api/v1/auth/logout
// ==========================================
async function logoutSession(rawToken) {
    await prisma_1.prisma.refreshToken.updateMany({
        where: {
            tokenHash: hash(rawToken),
            revokedAt: null,
        },
        data: {
            revokedAt: new Date(),
        },
    });
    return {
        message: "Logged out successfully",
    };
}
// ==========================================
// GET CURRENT AUTHENTICATED USER
// GET /api/v1/auth/me
// ==========================================
async function getCurrentUser(userId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            status: true,
            phoneVerified: true,
        },
    });
    if (!user || user.status !== "ACTIVE" || !user.phoneVerified) {
        throw new api_error_1.ApiError(401, "User account is not active or verified");
    }
    return user;
}
//# sourceMappingURL=auth.service.js.map