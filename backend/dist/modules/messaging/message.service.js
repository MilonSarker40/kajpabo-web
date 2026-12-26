"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConversations = getConversations;
exports.getMessages = getMessages;
exports.sendMessage = sendMessage;
exports.markMessagesRead = markMessagesRead;
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
async function verifyParticipant(conversationId, userId) {
    const participant = await prisma_1.prisma.conversationParticipant.findFirst({
        where: { conversationId, userId },
    });
    if (!participant) {
        throw new api_error_1.ApiError(403, "You are not a participant of this conversation");
    }
}
async function getConversations(userId) {
    return prisma_1.prisma.conversation.findMany({
        where: {
            participants: {
                some: { userId },
            },
        },
        include: {
            participants: {
                include: {
                    user: {
                        select: { id: true, name: true },
                    },
                },
            },
            messages: {
                orderBy: { createdAt: "desc" },
                take: 1,
            },
        },
        orderBy: { updatedAt: "desc" },
    });
}
async function getMessages(userId, conversationId, page = 1, limit = 30) {
    await verifyParticipant(conversationId, userId);
    const [items, total] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.message.findMany({
            where: { conversationId },
            include: {
                sender: {
                    select: { id: true, name: true },
                },
            },
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.message.count({ where: { conversationId } }),
    ]);
    return {
        items: items.reverse(),
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}
async function sendMessage(userId, conversationId, body) {
    await verifyParticipant(conversationId, userId);
    const message = await prisma_1.prisma.$transaction(async (tx) => {
        const created = await tx.message.create({
            data: {
                conversationId,
                senderId: userId,
                body,
            },
        });
        await tx.conversation.update({
            where: { id: conversationId },
            data: { updatedAt: new Date() },
        });
        const otherParticipants = await tx.conversationParticipant.findMany({
            where: {
                conversationId,
                userId: { not: userId },
            },
            select: { userId: true },
        });
        if (otherParticipants.length) {
            await tx.notification.createMany({
                data: otherParticipants.map((participant) => ({
                    userId: participant.userId,
                    type: "NEW_MESSAGE",
                    title: "New Message",
                    body: "You received a new message",
                    data: { conversationId, messageId: created.id },
                })),
            });
        }
        return created;
    });
    return message;
}
async function markMessagesRead(userId, conversationId) {
    await verifyParticipant(conversationId, userId);
    const result = await prisma_1.prisma.message.updateMany({
        where: {
            conversationId,
            senderId: { not: userId },
            readAt: null,
        },
        data: { readAt: new Date() },
    });
    return { updatedCount: result.count };
}
//# sourceMappingURL=message.service.js.map