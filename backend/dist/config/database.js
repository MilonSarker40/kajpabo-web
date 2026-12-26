"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const prisma_1 = require("./prisma");
// ==========================================
// CONNECT DATABASE
// ==========================================
async function connectDatabase() {
    await prisma_1.prisma.$connect();
}
// ==========================================
// DISCONNECT DATABASE
// ==========================================
async function disconnectDatabase() {
    await prisma_1.prisma.$disconnect();
}
//# sourceMappingURL=database.js.map