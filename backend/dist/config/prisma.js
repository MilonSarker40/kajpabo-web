"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.disconnectPrisma = disconnectPrisma;
const client_1 = require("@prisma/client");
// ==========================================
// PRISMA GLOBAL INSTANCE
// ==========================================
const globalForPrisma = globalThis;
// ==========================================
// CREATE PRISMA CLIENT
// ==========================================
const prismaClient = globalForPrisma.prisma ??
    new client_1.PrismaClient({
        log: process.env.NODE_ENV === "development"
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
exports.prisma = prismaClient;
// ==========================================
// GRACEFUL DATABASE DISCONNECTION
// ==========================================
async function disconnectPrisma() {
    await exports.prisma.$disconnect();
}
//# sourceMappingURL=prisma.js.map