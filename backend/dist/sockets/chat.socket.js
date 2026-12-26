"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeChatSocket = initializeChatSocket;
const socket_io_1 = require("socket.io");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = require("../config/prisma");
const env_1 = require("../config/env");
function initializeChatSocket(server) {
    const io = new socket_io_1.Server(server, {
        cors: {
            origin: env_1.env.FRONTEND_URL,
            credentials: true,
        },
    });
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;
            if (!token) {
                return next(new Error("Authentication required"));
            }
            const decoded = jsonwebtoken_1.default.verify(token, env_1.env.JWT_ACCESS_SECRET);
            const userId = decoded.sub ?? decoded.id;
            if (!userId) {
                return next(new Error("Invalid token"));
            }
            socket.data.user = { id: userId };
            next();
        }
        catch {
            next(new Error("Invalid or expired token"));
        }
    });
    io.on("connection", (socket) => {
        const userId = socket.data.user.id;
        socket.join(`user:${userId}`);
        socket.on("conversation:join", async (conversationId) => {
            if (typeof conversationId !== "string")
                return;
            const participant = await prisma_1.prisma.conversationParticipant.findFirst({
                where: { conversationId, userId },
            });
            if (participant) {
                socket.join(`conversation:${conversationId}`);
            }
        });
        socket.on("conversation:leave", (conversationId) => {
            socket.leave(`conversation:${conversationId}`);
        });
        socket.on("typing:start", async (conversationId) => {
            const participant = await prisma_1.prisma.conversationParticipant.findFirst({
                where: { conversationId, userId },
            });
            if (participant) {
                socket.to(`conversation:${conversationId}`).emit("typing:start", {
                    conversationId,
                    userId,
                });
            }
        });
        socket.on("typing:stop", async (conversationId) => {
            const participant = await prisma_1.prisma.conversationParticipant.findFirst({
                where: { conversationId, userId },
            });
            if (participant) {
                socket.to(`conversation:${conversationId}`).emit("typing:stop", {
                    conversationId,
                    userId,
                });
            }
        });
        socket.on("disconnect", () => {
            console.log(`User disconnected: ${userId}`);
        });
    });
    return io;
}
//# sourceMappingURL=chat.socket.js.map