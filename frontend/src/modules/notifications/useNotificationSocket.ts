"use client";

import { useEffect } from "react";

import { connectSocket, getSocket, getSocketUserId } from "@/lib/socket";
import { useAuthStore } from "@/modules/auth/auth.store";

import { useNotificationStore } from "./notification.store";

import type {
  Notification,
  NotificationUpdatedEvent,
} from "./notification.types";

// Refresh through REST if real-time delivery is unavailable.
// Even an apparently connected socket can miss an event.
const OFFLINE_REFRESH_INTERVAL = 30_000;
const CONNECTED_REFRESH_INTERVAL = 60_000;

interface UseNotificationSocketProps {
  currentUserId?: string;
}

interface SocketReadyEvent {
  userId: string;
}

type NotificationSocket = ReturnType<typeof connectSocket>;

// ==========================================
// NOTIFICATION SOCKET
// Mount once in the shared authenticated dashboard.
// ==========================================

export function useNotificationSocket({
  currentUserId,
}: UseNotificationSocketProps): void {
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const authenticatedUserId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    if (
      !initialized ||
      !authenticated ||
      !currentUserId ||
      authenticatedUserId !== currentUserId
    ) {
      return;
    }

    const userId = currentUserId;

    let disposed = false;
    let boundSocket: NotificationSocket | null = null;
    let detachSocketListeners: (() => void) | null = null;
    let lastRefreshRequestedAt = 0;

    // ========================================
    // SESSION GUARDS
    // ========================================

    function isCurrentSession(): boolean {
      const auth = useAuthStore.getState();

      return (
        !disposed &&
        auth.isInitialized &&
        auth.isAuthenticated &&
        auth.user?.id === userId
      );
    }

    function isCurrentSocket(socket: NotificationSocket): boolean {
      return (
        isCurrentSession() &&
        boundSocket === socket &&
        getSocket() === socket &&
        getSocketUserId() === userId
      );
    }

    // ========================================
    // AUTHORITATIVE REST REFRESH
    // ========================================

    function requestRefresh(): void {
      if (!isCurrentSession()) return;

      lastRefreshRequestedAt = Date.now();

      // Step 12's store owns request coalescing, the desired page,
      // session checks, and stale-response invalidation. REST must
      // remain usable even if no socket is connected.
      useNotificationStore.getState().requestRefresh();
    }

    // ========================================
    // SOCKET EVENT LISTENERS
    // ========================================

    function bindSocket(socket: NotificationSocket): void {
      if (boundSocket === socket) return;

      detachSocketListeners?.();
      boundSocket = socket;

      function handleNewNotification(notification: Notification): void {
        if (
          !isCurrentSocket(socket) ||
          !notification ||
          notification.userId !== userId
        ) {
          return;
        }

        // The store validates the remaining payload fields,
        // deduplicates recent IDs, and reconciles counts via REST.
        useNotificationStore.getState().addNotification(notification);
      }

      function handleNotificationUpdated(
        event: NotificationUpdatedEvent,
      ): void {
        if (!isCurrentSocket(socket) || event?.userId !== userId) return;

        // A notification may have been marked read in another tab.
        requestRefresh();
      }

      function handleSocketReady(event: SocketReadyEvent): void {
        if (!isCurrentSocket(socket) || event?.userId !== userId) return;

        // The backend has finished joining the authenticated user room.
        // Recover any notifications created before that room was ready.
        requestRefresh();
      }

      function handleConnect(): void {
        if (!isCurrentSocket(socket)) return;

        // Also supports older server deployments without socket:ready.
        requestRefresh();
      }

      function handleDisconnect(): void {
        if (isCurrentSocket(socket) && document.visibilityState === "visible") {
          requestRefresh();
        }
      }

      socket.on("connect", handleConnect);
      socket.on("disconnect", handleDisconnect);
      socket.on("socket:ready", handleSocketReady);
      socket.on("notification:new", handleNewNotification);
      socket.on("notification:updated", handleNotificationUpdated);

      detachSocketListeners = () => {
        socket.off("connect", handleConnect);
        socket.off("disconnect", handleDisconnect);
        socket.off("socket:ready", handleSocketReady);
        socket.off("notification:new", handleNewNotification);
        socket.off("notification:updated", handleNotificationUpdated);
      };
    }

    // ========================================
    // SHARED CONNECTION / RECOVERY
    // ========================================

    function ensureSocket(): void {
      if (!isCurrentSession()) return;

      try {
        const existing = getSocket();

        const socket =
          existing && getSocketUserId() === userId && existing.connected
            ? existing
            : connectSocket(userId);

        if (!isCurrentSession()) return;
        if (getSocket() !== socket || getSocketUserId() !== userId) return;

        // Rebind if the shared socket instance has been replaced.
        bindSocket(socket);
      } catch (error) {
        // A transport initialization failure must not block REST loading.
        if (process.env.NODE_ENV === "development") {
          console.warn("Unable to initialize notification socket.", error);
        }
      }
    }

    // ========================================
    // TAB VISIBILITY / NETWORK RECOVERY
    // ========================================

    function handleVisibilityOrFocus(): void {
      if (!isCurrentSession() || document.visibilityState !== "visible") {
        return;
      }

      ensureSocket();
      requestRefresh();
    }

    function handleOnline(): void {
      if (!isCurrentSession()) return;

      ensureSocket();
      requestRefresh();
    }

    const fallbackTimer = setInterval(() => {
      if (!isCurrentSession() || document.visibilityState !== "visible") {
        return;
      }

      ensureSocket();

      const connected =
        boundSocket !== null &&
        isCurrentSocket(boundSocket) &&
        boundSocket.connected;
      const refreshInterval = connected
        ? CONNECTED_REFRESH_INTERVAL
        : OFFLINE_REFRESH_INTERVAL;
      if (Date.now() - lastRefreshRequestedAt >= refreshInterval) {
        requestRefresh();
      }
    }, OFFLINE_REFRESH_INTERVAL);

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("online", handleOnline);
    // Load existing notifications even if Socket.IO is still connecting.
    ensureSocket();
    requestRefresh();

    // ========================================
    // CLEANUP
    // ========================================

    return () => {
      disposed = true;
      clearInterval(fallbackTimer);
      detachSocketListeners?.();
      detachSocketListeners = null;
      boundSocket = null;
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("online", handleOnline);

      // Messaging and notifications share the same connection.
      // Only the authentication/socket lifecycle should disconnect it.
    };
  }, [currentUserId, initialized, authenticated, authenticatedUserId]);
}
