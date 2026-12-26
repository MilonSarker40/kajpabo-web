import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";
import { validatePagination } from "../../utils/request-input";
import { getChatIO } from "../../sockets/chat.socket";
import { sendMessageSchema } from "./message.validation";
import {
  createNotification,
  emitNotifications,
} from "../notifications/notification.events";

// Public identity only. Never expose private contact information.
const publicUserSelect = {
  id: true,
  name: true,
  role: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const messageSenderInclude = {
  sender: { select: publicUserSelect },
} satisfies Prisma.MessageInclude;

async function verifyParticipant(
  db: Prisma.TransactionClient,
  conversationId: string,
  userId: string,
): Promise<void> {
  const participant = await db.conversationParticipant.findFirst({
    where: { conversationId, userId },
    select: { id: true },
  });

  if (!participant) {
    throw new ApiError(403, "You are not a participant of this conversation");
  }
}

// Only active, verified participants receive real-time events.
// Stored messages remain accessible through authorized REST requests.
async function getActiveRecipientIds(
  db: Prisma.TransactionClient,
  conversationId: string,
  excludedUserId: string,
): Promise<string[]> {
  const participants = await db.conversationParticipant.findMany({
    where: {
      conversationId,
      userId: { not: excludedUserId },
      user: { status: "ACTIVE", phoneVerified: true },
    },
    select: { userId: true },
  });

  return [...new Set(participants.map((participant) => participant.userId))];
}

function userRooms(userIds: string[]): string[] {
  return [...new Set(userIds)].map((id) => `user:${id}`);
}

// ==========================================
// LIST MY CONVERSATIONS
// ==========================================

export async function getConversations(userId: string) {
  const conversations = await prisma.conversation.findMany({
    where: {
      participants: { some: { userId } },
    },
    include: {
      participants: {
        include: {
          user: { select: publicUserSelect },
        },
      },
      messages: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: 1,
        include: messageSenderInclude,
      },
      _count: {
        select: {
          messages: {
            where: {
              senderId: { not: userId },
              readAt: null,
            },
          },
        },
      },
    },
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
  });

  return conversations.map(({ messages, _count, ...conversation }) => ({
    ...conversation,
    lastMessage: messages[0] ?? null,
    unreadCount: _count.messages,
  }));
}

// ==========================================
// GET CONVERSATION MESSAGES
// Latest page first; messages inside each page are chronological.
// ==========================================

export async function getMessages(
  userId: string,
  conversationId: string,
  page = 1,
  limit = 30,
) {
  const pagination = validatePagination(page, limit);

  const result = await prisma.$transaction(
    async (tx) => {
      await verifyParticipant(tx, conversationId, userId);

      const where = { conversationId };

      const [items, total] = await Promise.all([
        tx.message.findMany({
          where,
          include: messageSenderInclude,
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: pagination.skip,
          take: pagination.limit,
        }),
        tx.message.count({ where }),
      ]);

      return { items, total };
    },
    {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    },
  );

  return {
    items: [...result.items].reverse(),
    total: result.total,
    page: pagination.page,
    limit: pagination.limit,
    totalPages: Math.ceil(result.total / pagination.limit),
  };
}

// ==========================================
// SEND MESSAGE
// Persist message, activity and notifications atomically.
// ==========================================

export async function sendMessage(
  userId: string,
  conversationId: string,
  body: string,
) {
  const input = sendMessageSchema.parse({ body });

  const result = await prisma.$transaction(async (tx) => {
    await verifyParticipant(tx, conversationId, userId);

    const message = await tx.message.create({
      data: {
        conversationId,
        senderId: userId,
        body: input.body,
      },
      include: messageSenderInclude,
    });

    await tx.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    const participants = await tx.conversationParticipant.findMany({
      where: {
        conversationId,
        userId: { not: userId },
      },
      select: {
        userId: true,
        user: {
          select: {
            status: true,
            phoneVerified: true,
          },
        },
      },
    });

    // One notification per distinct recipient. Never notify the sender.
    const recipientIds = [
      ...new Set(participants.map((participant) => participant.userId)),
    ].filter((recipientId) => recipientId !== userId);

    const notifications = await Promise.all(
      recipientIds.map((recipientId) =>
        createNotification(tx, recipientId, {
          type: "NEW_MESSAGE",
          title: "New Message",
          body: `${message.sender.name} sent you a message.`,
          data: {
            event: "NEW_MESSAGE",
            conversationId,
            messageId: message.id,
            senderId: userId,
          },
        }),
      ),
    );

    const activeRecipientIds = [
      ...new Set(
        participants
          .filter(({ user }) => user.status === "ACTIVE" && user.phoneVerified)
          .map((participant) => participant.userId),
      ),
    ].filter((recipientId) => recipientId !== userId);

    return { message, notifications, activeRecipientIds };
  });

  // Emit only after commit. REST success must not depend on socket delivery.
  try {
    const io = getChatIO();

    if (io) {
      io.to(userRooms([userId, ...result.activeRecipientIds])).emit(
        "message:new",
        result.message,
      );
    }
  } catch (error) {
    console.error("Real-time message delivery failed:", error);
  }

  // Notification delivery is independent of message:new delivery.
  // A failure in the message socket event must not skip the bell update.
  // Unverified/inactive recipients retain their stored notification
  // for authorized REST access but do not receive live events.
  const activeRecipients = new Set(result.activeRecipientIds);

  emitNotifications(
    result.notifications.filter((notification) =>
      activeRecipients.has(notification.userId),
    ),
  );

  return result.message;
}

// ==========================================
// MARK RECEIVED MESSAGES AS READ
// Notify participants only after the read transaction commits.
// ==========================================

export async function markMessagesRead(userId: string, conversationId: string) {
  const result = await prisma.$transaction(async (tx) => {
    await verifyParticipant(tx, conversationId, userId);

    const updated = await tx.message.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    const recipientIds =
      updated.count > 0
        ? await getActiveRecipientIds(tx, conversationId, userId)
        : [];

    return {
      updatedCount: updated.count,
      recipientIds,
    };
  });

  if (result.updatedCount > 0) {
    try {
      const io = getChatIO();

      if (io) {
        // Invalidation event: clients reload the authoritative read status.
        // No message body or private account information is included.
        io.to(userRooms([userId, ...result.recipientIds])).emit(
          "message:read",
          {
            conversationId,
            readerId: userId,
          },
        );
      }
    } catch (error) {
      console.error("Real-time read receipt delivery failed:", error);
    }
  }

  // Keep the existing REST response shape unchanged.
  return { updatedCount: result.updatedCount };
}
