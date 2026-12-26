import { createHash, randomInt, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import { sendPhoneOtp } from "../../services/otp-delivery.service";
import { ApiError } from "../../utils/api-error";

import type {
  RegisterInput,
  LoginInput,
  RequestOtpInput,
  VerifyOtpInput,
} from "./auth.validation";

// ==========================================
// HELPERS
// ==========================================

const hash = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

const otpExpiryMinutes = env.OTP_TTL_MINUTES;
const maxAttempts = env.OTP_MAX_ATTEMPTS;
const cooldownSeconds = env.OTP_RESEND_COOLDOWN_SECONDS;
const refreshDays = env.REFRESH_TOKEN_TTL_DAYS;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

function isUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

// ==========================================
// JWT ACCESS TOKEN
// ==========================================

function createAccessToken(user: { id: string; role: string }): string {
  return jwt.sign({ role: user.role }, env.JWT_ACCESS_SECRET, {
    subject: user.id,
    expiresIn: env.ACCESS_TOKEN_TTL as jwt.SignOptions["expiresIn"],
  });
}

// ==========================================
// ISSUE ACCESS & REFRESH TOKENS
// ==========================================

async function issueTokens(user: { id: string; role: string }) {
  const refreshToken = randomBytes(48).toString("hex");

  await prisma.refreshToken.create({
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

async function checkOtpCooldown(phone: string): Promise<void> {
  const recentChallenge = await prisma.otpChallenge.findFirst({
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
    throw new ApiError(429, "Please wait before requesting another OTP");
  }
}

// ==========================================
// CREATE AND SEND REGISTRATION OTP
// ==========================================

async function createAndSendRegistrationOtp(phone: string, userId: string) {
  await checkOtpCooldown(phone);

  const now = new Date();
  const code = randomInt(100000, 1000000).toString();

  const expiresAt = new Date(now.getTime() + otpExpiryMinutes * 60 * 1000);

  // Invalidate previous active OTP challenges.
  await prisma.otpChallenge.updateMany({
    where: {
      phone,
      purpose: "REGISTER",
      consumedAt: null,
    },
    data: {
      consumedAt: now,
    },
  });

  const challenge = await prisma.otpChallenge.create({
    data: {
      phone,
      userId,
      purpose: "REGISTER",
      codeHash: hash(code),
      expiresAt,
    },
  });

  try {
    await sendPhoneOtp(phone, code);
  } catch (error) {
    await prisma.otpChallenge.updateMany({
      where: {
        id: challenge.id,
        consumedAt: null,
      },
      data: {
        consumedAt: new Date(),
      },
    });

    console.error("OTP delivery failed:", error);

    throw new ApiError(503, "OTP delivery is currently unavailable");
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

export async function register(input: RegisterInput) {
  const existingPhone = await prisma.user.findUnique({
    where: {
      phone: input.phone,
    },
  });

  if (existingPhone?.phoneVerified) {
    throw new ApiError(409, "Phone number is already registered");
  }

  if (existingPhone && existingPhone.status !== "ACTIVE") {
    throw new ApiError(403, "This account is not eligible for registration");
  }

  const existingEmail = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
    select: {
      id: true,
    },
  });

  if (existingEmail && existingEmail.id !== existingPhone?.id) {
    throw new ApiError(409, "Email address is already registered");
  }

  await checkOtpCooldown(input.phone);

  const passwordHash = await bcrypt.hash(input.password, 12);

  let userId: string;

  try {
    if (existingPhone) {
      const user = await prisma.user.update({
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
    } else {
      const user = await prisma.user.create({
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
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(
        409,
        "Email address or phone number is already registered",
      );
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

export async function requestOtp(input: RequestOtpInput) {
  const user = await prisma.user.findUnique({
    where: {
      phone: input.phone,
    },
  });

  if (!user) {
    throw new ApiError(400, "Unable to resend OTP for this account");
  }

  if (user.phoneVerified) {
    throw new ApiError(409, "Phone number is already verified");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Account is not active");
  }

  return createAndSendRegistrationOtp(user.phone, user.id);
}

// ==========================================
// VERIFY OTP
// POST /api/v1/auth/otp/verify
// ==========================================

export async function verifyOtp(input: VerifyOtpInput) {
  const now = new Date();

  const challenge = await prisma.otpChallenge.findFirst({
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
    throw new ApiError(400, "Invalid or expired OTP");
  }

  if (challenge.attempts >= maxAttempts) {
    throw new ApiError(429, "Maximum OTP attempts exceeded");
  }

  const inputCodeHash = hash(input.code);

  if (challenge.codeHash !== inputCodeHash) {
    const result = await prisma.otpChallenge.updateMany({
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
      throw new ApiError(429, "Maximum OTP attempts exceeded");
    }

    throw new ApiError(400, "Invalid or expired OTP");
  }

  const user = await prisma.user.findUnique({
    where: {
      id: challenge.userId,
    },
  });

  if (!user || user.phone !== input.phone) {
    throw new ApiError(400, "Invalid OTP request");
  }

  if (user.phoneVerified) {
    throw new ApiError(409, "Phone number is already verified");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Account is not active");
  }

  // Atomically consume OTP and verify the user.
  const verifiedUser = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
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
        throw new ApiError(400, "OTP already used or expired");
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
        throw new ApiError(409, "Account verification could not be completed");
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
    },
  );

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

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: {
      email: input.email,
    },
  });

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.password);

  if (!passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  if (!user.phoneVerified) {
    throw new ApiError(403, "Please verify your phone before login");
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

export async function refreshSession(rawToken: string) {
  const tokenHash = hash(rawToken);
  const now = new Date();

  const record = await prisma.refreshToken.findUnique({
    where: {
      tokenHash,
    },
    include: {
      user: true,
    },
  });

  if (!record || record.revokedAt || record.expiresAt <= now) {
    throw new ApiError(401, "Invalid refresh token");
  }

  if (record.user.status !== "ACTIVE" || !record.user.phoneVerified) {
    throw new ApiError(401, "Account is not eligible for token refresh");
  }

  const nextRefreshToken = randomBytes(48).toString("hex");

  const rotated = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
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
        throw new ApiError(401, "Refresh token already used");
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
    },
  );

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

export async function logoutSession(rawToken: string) {
  await prisma.refreshToken.updateMany({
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

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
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
    throw new ApiError(401, "User account is not active or verified");
  }

  return user;
}
