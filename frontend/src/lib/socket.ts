"use client";

import { io, type Socket } from "socket.io-client";
import axios from "axios";

import apiClient from "./axios";
import API_ENDPOINTS from "./api-endpoints";

const MAX_SESSION_RECOVERY_ATTEMPTS = 3;
const SESSION_RECOVERY_DELAY = 1000;
const SESSION_CHECK_TIMEOUT = 10_000;

interface SessionResponse {
  success: boolean;
  data: {
    user: {
      id: string;
      role: "ADMIN" | "CLIENT" | "EMPLOYEE";
    } | null;
  };
}

interface SocketContext {
  socket: Socket;
  userId: string;
  recoveryAttempts: number;
  recovering: boolean;
  recoveryRequested: boolean;
  recoveryTimer: ReturnType<typeof setTimeout> | null;
  recoveryController: AbortController | null;
  cleanup: () => void;
}

let socketContext: SocketContext | null = null;
const statusListeners = new Set<() => void>();

// ==========================================
// SOCKET ORIGIN
// ==========================================

function getSocketUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SOCKET_URL?.trim();

  if (configured) return configured;

  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (apiUrl) {
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : undefined;

      const url = new URL(apiUrl, origin);

      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.origin;
      }
    } catch {
      // Preserve the existing development fallback.
    }
  }

  return "http://localhost:5000";
}

// ==========================================
// CONNECTION STATUS SUBSCRIPTION
// ==========================================

function notifySocketStatus(): void {
  for (const listener of [...statusListeners]) {
    listener();
  }
}

// Compatible with React useSyncExternalStore.
export function subscribeSocketStatus(listener: () => void): () => void {
  statusListeners.add(listener);

  return () => {
    statusListeners.delete(listener);
  };
}

// ==========================================
// CURRENT CONNECTION & RECOVERY
// ==========================================

function isCurrentContext(context: SocketContext): boolean {
  return socketContext === context;
}

function clearRecoveryTimer(context: SocketContext): void {
  if (context.recoveryTimer !== null) {
    clearTimeout(context.recoveryTimer);
    context.recoveryTimer = null;
  }
}

function cancelRecovery(context: SocketContext): void {
  clearRecoveryTimer(context);
  context.recoveryRequested = false;
  context.recoveryController?.abort();
  context.recoveryController = null;
}

function expireAuthentication(context: SocketContext): void {
  if (!isCurrentContext(context)) return;

  disconnectSocket();

  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("kajpabo:auth-expired"));
  }
}

function scheduleSessionRecovery(context: SocketContext): void {
  if (
    !isCurrentContext(context) ||
    context.socket.connected ||
    context.recoveryTimer !== null ||
    context.recoveryAttempts >= MAX_SESSION_RECOVERY_ATTEMPTS
  ) {
    return;
  }

  if (context.recovering) {
    context.recoveryRequested = true;
    return;
  }

  const delay = SESSION_RECOVERY_DELAY * Math.pow(2, context.recoveryAttempts);

  context.recoveryTimer = setTimeout(() => {
    context.recoveryTimer = null;
    void recoverSocketSession(context);
  }, delay);
}

async function recoverSocketSession(context: SocketContext): Promise<void> {
  if (
    !isCurrentContext(context) ||
    context.recovering ||
    context.socket.connected ||
    context.socket.active ||
    context.recoveryAttempts >= MAX_SESSION_RECOVERY_ATTEMPTS
  ) {
    return;
  }

  const controller = new AbortController();

  context.recovering = true;
  context.recoveryRequested = false;
  context.recoveryAttempts += 1;
  context.recoveryController = controller;

  let shouldRetry = false;

  try {
    // Reuse the existing Axios refresh/session handling.
    const response = await apiClient.get<SessionResponse>(
      API_ENDPOINTS.AUTH.SESSION,
      {
        signal: controller.signal,
        timeout: SESSION_CHECK_TIMEOUT,
      },
    );

    if (!isCurrentContext(context) || controller.signal.aborted) return;

    const user = response.data?.data?.user;

    if (user === null) {
      expireAuthentication(context);
      return;
    }

    if (!user?.id) {
      throw new Error("Invalid authentication session response.");
    }

    if (user.id !== context.userId) {
      // A different account now owns the browser session.
      // Never emit a global auth-expired event for that new account.
      disconnectSocket();
      return;
    }

    if (!response.data.success) {
      throw new Error("Unable to verify authentication session.");
    }

    if (!context.socket.connected && !context.socket.active) {
      context.socket.connect();
    }
  } catch (error) {
    if (
      !isCurrentContext(context) ||
      controller.signal.aborted ||
      axios.isCancel(error)
    ) {
      return;
    }

    if (axios.isAxiosError(error)) {
      const status = error.response?.status;

      if (status === 401 || status === 403) {
        expireAuthentication(context);
        return;
      }
    }

    // Network failures should not be treated as a logout.
    shouldRetry = true;

    if (process.env.NODE_ENV === "development") {
      console.warn("Socket session recovery failed.");
    }
  } finally {
    if (context.recoveryController === controller) {
      context.recoveryController = null;
    }

    context.recovering = false;

    if (
      isCurrentContext(context) &&
      !context.socket.connected &&
      (shouldRetry || context.recoveryRequested)
    ) {
      context.recoveryRequested = false;
      scheduleSessionRecovery(context);
    }
  }
}

// ==========================================
// SOCKET LIFECYCLE LISTENERS
// ==========================================

function registerSocketEvents(context: SocketContext): void {
  const socket = context.socket;

  function handleConnect(): void {
    if (!isCurrentContext(context)) return;

    clearRecoveryTimer(context);
    context.recoveryAttempts = 0;
    context.recoveryRequested = false;

    notifySocketStatus();
  }

  function handleDisconnect(reason: string): void {
    if (!isCurrentContext(context)) return;

    notifySocketStatus();

    if (reason === "io client disconnect") return;

    // Socket.IO manages transport-level reconnection while active.
    if (!socket.active) {
      scheduleSessionRecovery(context);
    }
  }

  function handleConnectError(error: Error): void {
    if (!isCurrentContext(context)) return;

    notifySocketStatus();

    if (process.env.NODE_ENV === "development") {
      console.warn("Socket connection failed:", error.message);
    }

    // Authentication middleware rejection needs a fresh session check.
    if (!socket.active) {
      scheduleSessionRecovery(context);
    }
  }

  function beginManualRecovery(): void {
    if (!isCurrentContext(context)) return;

    // A manager can remain subscribed after automatic retries are exhausted.
    // Explicitly end that cycle before attempting session recovery.
    if (socket.active || socket.connected) socket.disconnect();

    notifySocketStatus();
    scheduleSessionRecovery(context);
  }

  function handleAuthExpired(): void {
    beginManualRecovery();
  }

  function handleReconnectFailed(): void {
    beginManualRecovery();
  }

  function handleOnline(): void {
    if (
      !isCurrentContext(context) ||
      socket.connected ||
      socket.active ||
      context.recovering ||
      context.recoveryTimer !== null
    ) {
      return;
    }

    context.recoveryAttempts = 0;
    scheduleSessionRecovery(context);
  }

  socket.on("connect", handleConnect);
  socket.on("disconnect", handleDisconnect);
  socket.on("connect_error", handleConnectError);
  socket.on("auth:expired", handleAuthExpired);
  socket.io.on("reconnect_failed", handleReconnectFailed);

  if (typeof window !== "undefined") {
    window.addEventListener("online", handleOnline);
  }

  context.cleanup = () => {
    socket.off("connect", handleConnect);
    socket.off("disconnect", handleDisconnect);
    socket.off("connect_error", handleConnectError);
    socket.off("auth:expired", handleAuthExpired);
    socket.io.off("reconnect_failed", handleReconnectFailed);

    if (typeof window !== "undefined") {
      window.removeEventListener("online", handleOnline);
    }
  };
}

// ==========================================
// PUBLIC SOCKET HELPERS
// ==========================================

export function connectSocket(currentUserId: string): Socket {
  if (typeof currentUserId !== "string" || !currentUserId.trim()) {
    throw new Error("Authenticated user is required to connect Socket.IO.");
  }

  if (socketContext && socketContext.userId !== currentUserId) {
    disconnectSocket();
  }

  if (socketContext) {
    const context = socketContext;

    if (
      !context.socket.connected &&
      !context.socket.active &&
      !context.recovering &&
      context.recoveryTimer === null
    ) {
      // An explicit connection request permits another bounded recovery cycle.
      context.recoveryAttempts = 0;
      scheduleSessionRecovery(context);
    }

    return context.socket;
  }

  const socket = io(getSocketUrl(), {
    withCredentials: true,
    forceNew: true,
    autoConnect: false,
    transports: ["websocket", "polling"],
    timeout: 15_000,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    randomizationFactor: 0.5,
  });

  const context: SocketContext = {
    socket,
    userId: currentUserId,
    recoveryAttempts: 0,
    recovering: false,
    recoveryRequested: false,
    recoveryTimer: null,
    recoveryController: null,
    cleanup: () => undefined,
  };

  socketContext = context;
  registerSocketEvents(context);
  socket.connect();
  notifySocketStatus();
  return socket;
}

export function getSocket(): Socket | null {
  return socketContext?.socket ?? null;
}

export function getSocketUserId(): string | null {
  return socketContext?.userId ?? null;
}

export function isSocketConnected(): boolean {
  return socketContext?.socket.connected ?? false;
}

export function disconnectSocket(): void {
  const context = socketContext;
  if (!context) return;

  // Invalidate the old account before cancelling asynchronous work.
  socketContext = null;
  cancelRecovery(context);
  context.cleanup();
  context.socket.removeAllListeners();
  context.socket.disconnect();
  notifySocketStatus();
}
