import { PrismaClient } from "@prisma/client";

// ==========================================
// PRISMA GLOBAL INSTANCE
// ==========================================

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

// ==========================================
// CREATE PRISMA CLIENT
// ==========================================

const prismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "warn", "error"]
        : ["error"],
  });

// ==========================================
// PREVENT MULTIPLE INSTANCES IN DEVELOPMENT
// ==========================================

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prismaClient;
}

// ==========================================
// EXPORT PRISMA
// ==========================================

export const prisma = prismaClient;

// ==========================================
// GRACEFUL DATABASE DISCONNECTION
// ==========================================

export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}
