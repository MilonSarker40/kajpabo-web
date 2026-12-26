"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotifications = getNotifications;
exports.markAsRead = markAsRead;
exports.markAllAsRead = markAllAsRead;
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
async function getNotifications(userId, page = 1, limit = 20) {
    const where = { userId };
    const [items, total, unreadCount] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.notification.findMany({
            where,
            orderBy: { createdAt: "desc" },
            skip: (page - 1) * limit,
            take: limit,
        }),
        prisma_1.prisma.notification.count({ where }),
        prisma_1.prisma.notification.count({
            where: { userId, readAt: null },
        }),
    ]);
    return {
        items,
        total,
        unreadCount,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
    };
}
async function markAsRead(userId, id) {
    const result = await prisma_1.prisma.notification.updateMany({
        where: { id, userId, readAt: null },
        data: { readAt: new Date() },
    });
    if (!result.count) {
        const notification = await prisma_1.prisma.notification.findFirst({
            where: { id, userId },
        });
        if (!notification) {
            throw new api_error_1.ApiError(404, "Notification not found");
        }
    }
    return { message: "Notification marked as read" };
}
async function markAllAsRead(userId) {
    const result = await prisma_1.prisma.notification.updateMany({
        where: { userId, readAt: null },
        data: { readAt: new Date() },
    });
    return {
        message: "Notifications marked as read",
        count: result.count,
    };
}
//# sourceMappingURL=notification.service.js.map