import { Server, type Socket } from "socket.io";
import type { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma";
import { env } from "../config/env";

type SocketUserRole = "ADMIN" | "CLIENT" | "EMPLOYEE";

interface SocketUser {
  id: string;
  role: SocketUserRole;
  expiresAt: number;
}

type ConversationEvent =
  | "conversation:join"
  | "conversation:leave"
  | "typing:start"
  | "typing:stop";

const EVENT_RATE_LIMIT = 120;
const EVENT_RATE_WINDOW = 10_000;
const MAX_PENDING_EVENTS = 40;
const MAX_CONVERSATION_ID_LENGTH = 128;
const ACCOUNT_RECHECK_INTERVAL = 30_000;
const MAX_TIMEOUT = 2_147_483_647;

let chatIO: Server | null = null;

export function getChatIO(): Server | null {
  return chatIO;
}

function getCookie(
  cookieHeader: string | undefined,
  name: string,
): string | undefined {
  const cookie = cookieHeader
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  if (!cookie) return undefined;

  try {
    return decodeURIComponent(cookie.slice(name.length + 1));
  } catch {
    return undefined;
  }
}

function isValidRole(role: unknown): role is SocketUserRole {
  return role === "ADMIN" || role === "CLIENT" || role === "EMPLOYEE";
}

// Same normalized ID format as message.validation.ts.
// Kept local so the existing socket module does not depend on a REST module path.
function parseConversationId(value: unknown): string | null {
  if (typeof value !== "string") return null;

  const id = value.trim();

  return id.length > 0 &&
    id.length <= MAX_CONVERSATION_ID_LENGTH &&
    /^[a-zA-Z0-9_-]+$/.test(id)
    ? id
    : null;
}

function getUserRoom(userId: string): string {
  return `user:${userId}`;
}

function getConversationRoom(conversationId: string): string {
  return `conversation:${conversationId}`;
}

async function isConversationParticipant(
  conversationId: string,
  userId: string,
): Promise<boolean> {
  const participant = await prisma.conversationParticipant.findFirst({
    where: { conversationId, userId },
    select: { id: true },
  });

  return Boolean(participant);
}

async function isActiveSocketUser(socketUser: SocketUser): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: socketUser.id },
    select: {
      role: true,
      status: true,
      phoneVerified: true,
    },
  });

  return Boolean(
    user &&
    user.status === "ACTIVE" &&
    user.phoneVerified &&
    user.role === socketUser.role,
  );
}

function isSessionExpired(user: SocketUser): boolean {
  return Date.now() >= user.expiresAt;
}

function expireSocket(
  socket: Socket,
  message = "Authentication session expired",
): void {
  if (!socket.connected) return;
  socket.emit("auth:expired", { message });
  socket.disconnect(true);
}

// ==========================================
// SOCKET.IO INITIALIZATION
// ==========================================

export function initializeChatSocket(server: HttpServer): Server {
  const allowedOrigin = new URL(env.FRONTEND_URL).origin;

  const io = new Server(server, {
    cors: {
      origin: allowedOrigin,
      credentials: true,
      methods: ["GET", "POST"],
    },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      callback(null, origin === undefined || origin === allowedOrigin);
    },
    pingInterval: 25_000,
    pingTimeout: 20_000,
    connectTimeout: 20_000,
    maxHttpBufferSize: 100_000,
    transports: ["websocket", "polling"],
  });

  chatIO = io;

  // ========================================
  // AUTHENTICATE HTTPONLY COOKIE
  // ========================================

  io.use(async (socket, next) => {
    try {
      const token = getCookie(socket.handshake.headers.cookie, "accessToken");
      if (!token) return next(new Error("Authentication required"));
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
        algorithms: ["HS256"],
      });

      if (
        typeof decoded === "string" ||
        typeof decoded.sub !== "string" ||
        !decoded.sub.trim() ||
        typeof decoded.exp !== "number" ||
        !Number.isFinite(decoded.exp) ||
        !isValidRole(decoded.role)
      ) {
        return next(new Error("Invalid token"));
      }

      const expiresAt = decoded.exp * 1000;

      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        return next(new Error("Access token expired"));
      }

      const user = await prisma.user.findUnique({
        where: { id: decoded.sub },
        select: {
          id: true,
          role: true,
          status: true,
          phoneVerified: true,
        },
      });

      if (!user) return next(new Error("Authentication failed"));
      if (user.status !== "ACTIVE") {
        return next(new Error("Account is not active"));
      }
      if (!user.phoneVerified) {
        return next(new Error("Phone verification required"));
      }
      if (!isValidRole(user.role) || user.role !== decoded.role) {
        return next(new Error("Invalid account role"));
      }

      socket.data.user = {
        id: user.id,
        role: user.role,
        expiresAt,
      } satisfies SocketUser;

      return next();
    } catch {
      return next(new Error("Invalid or expired authentication"));
    }
  });

  // ========================================
  // CONNECTION LIFECYCLE
  // ========================================

  io.on("connection", (socket) => {
    const user = socket.data.user as SocketUser;
    const userId = user.id;

    if (isSessionExpired(user)) {
      expireSocket(socket);
      return;
    }

    let expirationTimer: ReturnType<typeof setTimeout> | null = null;
    let recheckInProgress = false;
    let eventCount = 0;
    let eventWindowStartedAt = Date.now();
    let pendingEvents = 0;
    let eventQueue: Promise<void> = Promise.resolve();

    function isCurrentSession(): boolean {
      if (!socket.connected) return false;

      if (isSessionExpired(user)) {
        expireSocket(socket);
        return false;
      }

      return true;
    }

    async function authorizeAccount(): Promise<boolean> {
      if (!isCurrentSession()) return false;

      const active = await isActiveSocketUser(user);

      if (!socket.connected) return false;

      if (!active) {
        expireSocket(socket, "Account is no longer authorized");
        return false;
      }

      return isCurrentSession();
    }

    function scheduleExpiration(): void {
      const remaining = user.expiresAt - Date.now();

      if (remaining <= 0) {
        expireSocket(socket);
        return;
      }

      expirationTimer = setTimeout(
        () => {
          if (socket.connected) scheduleExpiration();
        },
        Math.min(remaining, MAX_TIMEOUT),
      );

      expirationTimer.unref();
    }

    function isRateLimited(): boolean {
      const now = Date.now();

      if (now - eventWindowStartedAt >= EVENT_RATE_WINDOW) {
        eventWindowStartedAt = now;
        eventCount = 0;
      }

      return ++eventCount > EVENT_RATE_LIMIT;
    }

    // Serialize conversation actions and bound outstanding work.
    function enqueueEvent(
      event: ConversationEvent,
      rawId: unknown,
      handler: (conversationId: string) => Promise<void>,
    ): void {
      if (!isCurrentSession()) return;

      // Even malformed supported events count against the rate limit.
      if (isRateLimited() || pendingEvents >= MAX_PENDING_EVENTS) {
        socket.emit("socket:error", {
          message: "Too many socket events. Please try again.",
        });
        socket.disconnect(true);
        return;
      }

      const conversationId = parseConversationId(rawId);

      if (!conversationId) return;

      pendingEvents += 1;

      eventQueue = eventQueue
        .then(async () => {
          if (!isCurrentSession()) return;
          await handler(conversationId);
        })
        .catch((error: unknown) => {
          console.error(`${event} error:`, error);
        })
        .finally(() => {
          pendingEvents -= 1;
        });
    }

    async function leaveConversation(conversationId: string): Promise<void> {
      const room = getConversationRoom(conversationId);
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit("typing:stop", { conversationId, userId });
      await socket.leave(room);
    }

    // A socket represents one active chat window. Separate tabs have their own sockets.
    async function joinConversation(conversationId: string): Promise<void> {
      if (!(await authorizeAccount())) return;

      const participant = await isConversationParticipant(
        conversationId,
        userId,
      );

      if (!isCurrentSession()) return;

      if (!participant) {
        await leaveConversation(conversationId);
        socket.emit("socket:error", {
          message: "You do not have access to this conversation",
        });
        return;
      }

      const targetRoom = getConversationRoom(conversationId);

      for (const room of [...socket.rooms]) {
        if (room.startsWith("conversation:") && room !== targetRoom) {
          await leaveConversation(room.slice("conversation:".length));
        }
      }

      if (isCurrentSession()) await socket.join(targetRoom);
    }

    async function relayTyping(
      event: "typing:start" | "typing:stop",
      conversationId: string,
    ): Promise<void> {
      const room = getConversationRoom(conversationId);

      if (!socket.rooms.has(room)) return;
      if (!(await authorizeAccount())) return;

      const participant = await isConversationParticipant(
        conversationId,
        userId,
      );

      if (!isCurrentSession()) return;

      if (!participant) {
        await leaveConversation(conversationId);
        return;
      }

      if (socket.rooms.has(room)) {
        socket.to(room).emit(event, { conversationId, userId });
      }
    }

    // Recheck passive connections, not only sockets that send events.
    const accountTimer = setInterval(() => {
      if (recheckInProgress || !isCurrentSession()) return;

      recheckInProgress = true;

      void (async () => {
        if (!(await authorizeAccount())) return;

        // Removed participants should not remain in typing rooms indefinitely.
        const rooms = [...socket.rooms].filter((room) =>
          room.startsWith("conversation:"),
        );

        for (const room of rooms) {
          const conversationId = room.slice("conversation:".length);
          const allowed = await isConversationParticipant(
            conversationId,
            userId,
          );

          if (!isCurrentSession()) return;

          if (!allowed) await leaveConversation(conversationId);
        }
      })()
        .catch((error: unknown) => {
          console.error("Socket session recheck failed:", error);
          // Do not keep an unverifiable session connected.
          if (socket.connected) {
            socket.emit("socket:error", {
              message: "Unable to verify your socket session.",
            });
            socket.disconnect(true);
          }
        })
        .finally(() => {
          recheckInProgress = false;
        });
    }, ACCOUNT_RECHECK_INTERVAL);

    accountTimer.unref();

    socket.on("disconnecting", () => {
      for (const room of socket.rooms) {
        if (!room.startsWith("conversation:")) continue;

        socket.to(room).emit("typing:stop", {
          conversationId: room.slice("conversation:".length),
          userId,
        });
      }
    });

    socket.on("disconnect", () => {
      if (expirationTimer) clearTimeout(expirationTimer);
      clearInterval(accountTimer);
    });

    socket.on("conversation:join", (id: unknown) => {
      enqueueEvent("conversation:join", id, joinConversation);
    });

    socket.on("conversation:leave", (id: unknown) => {
      enqueueEvent("conversation:leave", id, leaveConversation);
    });

    socket.on("typing:start", (id: unknown) => {
      enqueueEvent("typing:start", id, (conversationId) =>
        relayTyping("typing:start", conversationId),
      );
    });

    socket.on("typing:stop", (id: unknown) => {
      enqueueEvent("typing:stop", id, (conversationId) =>
        relayTyping("typing:stop", conversationId),
      );
    });

    scheduleExpiration();

    // ======================================
    // PRIVATE USER ROOM / REAL-TIME DELIVERY
    // ======================================

    // Every authenticated ADMIN, CLIENT and EMPLOYEE joins exactly
    // their own user room, independent of the active conversation.
    // Start joining immediately, not in a deferred microtask.
    // Await completion for adapters that perform asynchronous joins.
    async function joinPrivateUserRoom(): Promise<void> {
      if (!isCurrentSession()) return;

      const room = getUserRoom(userId);

      try {
        await socket.join(room);
        if (!isCurrentSession()) {
          // Handle a disconnect or session expiry during an async join.
          await socket.leave(room);
          return;
        }

        if (!socket.rooms.has(room)) {
          throw new Error("Private user room was not registered");
        }

        // The frontend can refresh REST notifications/conversations
        // now that real-time delivery is ready. REST remains the source
        // of truth for events missed while disconnected or joining.
        socket.emit("socket:ready", { userId });
      } catch (error: unknown) {
        console.error("Unable to join private user room:", error);

        if (socket.connected) {
          socket.emit("socket:error", {
            message: "Unable to initialize real-time delivery.",
          });
          socket.disconnect(true);
        }
      }
    }
    void joinPrivateUserRoom();
  });

  return io;
}
