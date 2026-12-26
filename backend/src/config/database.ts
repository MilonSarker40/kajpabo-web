import { prisma } from "./prisma";

// ==========================================
// CONNECT DATABASE
// ==========================================

export async function connectDatabase(): Promise<void> {
  await prisma.$connect();
}

// ==========================================
// DISCONNECT DATABASE
// ==========================================

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
}
