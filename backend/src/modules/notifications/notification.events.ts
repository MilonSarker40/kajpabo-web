import type { Notification, NotificationType, Prisma } from "@prisma/client";

import { getChatIO } from "../../sockets/chat.socket";

// ==========================================
// NOTIFICATION EVENT INPUT
// ==========================================

export interface NotificationEventInput {
  type: NotificationType;
  title: string;
  body: string;
  data?: Prisma.InputJsonObject;
}

// ==========================================
// CREATE SINGLE USER NOTIFICATION
// ==========================================

export async function createNotification(
  tx: Prisma.TransactionClient,
  userId: string,
  input: NotificationEventInput,
): Promise<Notification> {
  return tx.notification.create({
    data: {
      userId,

      type: input.type,

      title: input.title,

      body: input.body,

      ...(input.data !== undefined ? { data: input.data } : {}),
    },
  });
}

// ==========================================
// CREATE MULTIPLE USER NOTIFICATIONS
// ==========================================

export async function createUserNotifications(
  tx: Prisma.TransactionClient,
  userIds: readonly string[],
  input: NotificationEventInput,
): Promise<Notification[]> {
  // Remove empty and duplicate user IDs.

  const recipientIds = [
    ...new Set(userIds.map((userId) => userId.trim()).filter(Boolean)),
  ];

  if (recipientIds.length === 0) {
    return [];
  }

  return Promise.all(
    recipientIds.map((userId) => createNotification(tx, userId, input)),
  );
}

// ==========================================
// CREATE ADMIN NOTIFICATIONS
// ==========================================

export async function createAdminNotifications(
  tx: Prisma.TransactionClient,
  input: NotificationEventInput,
): Promise<Notification[]> {
  // Find all active administrators.

  const admins = await tx.user.findMany({
    where: {
      role: "ADMIN",
      status: "ACTIVE",
    },

    select: {
      id: true,
    },
  });

  // Create a separate notification for
  // each active administrator.

  return createUserNotifications(
    tx,
    admins.map((admin) => admin.id),
    input,
  );
}

// ==========================================
// EMIT SINGLE REAL-TIME NOTIFICATION
// ==========================================

export function emitNotification(notification: Notification): void {
  try {
    const io = getChatIO();
    if (!io) {
      return;
    }

    io.to(`user:${notification.userId}`).emit("notification:new", notification);
  } catch (error) {
    // The notification is already stored
    // in the database.
    // Socket delivery failure must not
    // invalidate a successful transaction.

    console.error("Real-time notification delivery failed:", error);
  }
}

// ==========================================
// EMIT MULTIPLE REAL-TIME NOTIFICATIONS
// ==========================================

export function emitNotifications(
  notifications: readonly Notification[],
): void {
  for (const notification of notifications) {
    emitNotification(notification);
  }
}

// ==========================================
// EMIT NOTIFICATION UPDATE EVENT
// ==========================================

export function emitNotificationUpdate(userId: string): void {
  try {
    const io = getChatIO();

    if (!io) {
      return;
    }

    io.to(`user:${userId}`).emit("notification:updated", {
      userId,
    });
  } catch (error) {
    console.error("Real-time notification update failed:", error);
  }
}
