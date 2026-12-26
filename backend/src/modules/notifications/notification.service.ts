import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import { validatePagination } from "../../utils/request-input";
import { getChatIO } from "../../sockets/chat.socket";

// ==========================================
// NOTIFICATION SOCKET SYNCHRONIZATION
// ==========================================

function emitNotificationUpdate(userId: string): void {
  try {
    const io = getChatIO();

    if (!io) return;

    io.to(`user:${userId}`).emit("notification:updated", {
      userId,
    });
  } catch (error) {
    console.error("Real-time notification update failed:", error);
  }
}

// ==========================================
// GET USER NOTIFICATIONS
// ==========================================

export async function getNotifications(userId: string, page = 1, limit = 20) {
  const pagination = validatePagination(page, limit);

  const where = { userId };

  const [items, total, unreadCount] = await prisma.$transaction(
    [
      prisma.notification.findMany({
        where,

        orderBy: [{ createdAt: "desc" }, { id: "desc" }],

        skip: pagination.skip,
        take: pagination.limit,
      }),

      prisma.notification.count({
        where,
      }),

      prisma.notification.count({
        where: {
          userId,
          readAt: null,
        },
      }),
    ],
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  return {
    items,
    total,
    unreadCount,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: Math.ceil(total / pagination.limit),
  };
}

// ==========================================
// MARK SINGLE NOTIFICATION AS READ
// ==========================================

export async function markAsRead(userId: string, notificationId: string) {
  const updatedCount = await prisma.$transaction(async (tx) => {
    const result = await tx.notification.updateMany({
      where: {
        id: notificationId,
        userId,
        readAt: null,
      },

      data: {
        readAt: new Date(),
      },
    });

    if (result.count === 0) {
      const notification = await tx.notification.findFirst({
        where: {
          id: notificationId,
          userId,
        },

        select: {
          id: true,
        },
      });

      if (!notification) {
        throw new ApiError(404, "Notification not found");
      }
    }

    return result.count;
  });

  // Emit only after the database transaction succeeds.
  if (updatedCount > 0) {
    emitNotificationUpdate(userId);
  }
  return {
    message: "Notification marked as read",
  };
}

// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// ==========================================
export async function markAllAsRead(userId: string) {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },

    data: {
      readAt: new Date(),
    },
  });

  if (result.count > 0) {
    emitNotificationUpdate(userId);
  }

  return {
    message: "Notifications marked as read",
    count: result.count,
  };
}
