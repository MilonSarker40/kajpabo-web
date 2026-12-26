"use client";

import { create } from "zustand";
import axios from "axios";
import { useAuthStore } from "@/modules/auth/auth.store";
import notificationApi from "./notification.api";
import type { Notification, NotificationState } from "./notification.types";

// ==========================================
// CONFIGURATION
// ==========================================
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const REFRESH_DELAY = 200;
const MAX_SEEN_NOTIFICATIONS = 4000;
const MAX_FETCH_ATTEMPTS = 3;

// ==========================================
// SESSION & REQUEST TRACKING
// ==========================================
interface StoreSession {
  userId: string;
  version: number;
}

let ownerId: string | null = null;
let storeVersion = 0;
let fetchRequestId = 0;
let dataRevision = 0;
let desiredPage = DEFAULT_PAGE;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let pendingFetch: {
  page: number;
  promise: Promise<void>;
} | null = null;

let pendingMarkAll: Promise<void> | null = null;
const pendingReads = new Map<string, Promise<void>>();
const seenNotificationIds = new Set<string>();

// ==========================================
// INITIAL STATE
// ==========================================
// Extra state is declared locally to keep notification.types.ts compatible.
export interface NotificationStoreState extends NotificationState {
  ownerUserId: string | null;
  requestRefresh: () => void;
}

const initialState = {
  ownerUserId: null as string | null,
  notifications: [] as Notification[],
  unreadCount: 0,
  total: 0,
  page: DEFAULT_PAGE,
  limit: DEFAULT_LIMIT,
  totalPages: 0,
  loading: false,
  error: null as string | null,
};

// ==========================================
// AUTHENTICATED USER
// ==========================================

function getAuthenticatedUserId(): string | null {
  const auth = useAuthStore.getState();
  return auth.isInitialized && auth.isAuthenticated
    ? auth.user?.id || null
    : null;
}

// ==========================================
// VERIFY REQUEST SESSION
// ==========================================
function isCurrentSession(session: StoreSession) {
  return (
    ownerId === session.userId &&
    storeVersion === session.version &&
    getAuthenticatedUserId() === session.userId
  );
}

// ==========================================
// CLEAR PENDING REFRESH
// ==========================================
function clearRefreshTimer() {
  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

// ==========================================
// INVALIDATE PREVIOUS SESSION
// ==========================================
function invalidateSession() {
  storeVersion += 1;
  fetchRequestId += 1;
  dataRevision += 1;
  desiredPage = DEFAULT_PAGE;
  pendingFetch = null;
  pendingMarkAll = null;
  pendingReads.clear();
  seenNotificationIds.clear();
  clearRefreshTimer();
}

// ==========================================
// ERROR HANDLER
// ==========================================
function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

// ==========================================
// NOTIFICATION ID TRACKING
// ==========================================
function rememberNotification(id: string) {
  if (seenNotificationIds.has(id)) return;
  seenNotificationIds.add(id);
  if (seenNotificationIds.size > MAX_SEEN_NOTIFICATIONS) {
    const oldestId = seenNotificationIds.values().next().value;
    if (oldestId !== undefined) {
      seenNotificationIds.delete(oldestId);
    }
  }
}

// ==========================================
// SORT NOTIFICATIONS
// ==========================================
function sortNotifications(items: Notification[]) {
  return [...items].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
      b.id.localeCompare(a.id),
  );
}

// ==========================================
// NOTIFICATION STORE
// ==========================================
export const useNotificationStore = create<NotificationStoreState>(
  (set, get) => {
    // Subscribe lazily to avoid accessing the auth store during circular
    // module initialization. Clear private data even if no request is made.
    let authSubscribed = false;
    function subscribeToAuth(): void {
      if (authSubscribed) return;
      authSubscribed = true;
      useAuthStore.subscribe((next, previous) => {
        const nextId =
          next.isInitialized && next.isAuthenticated
            ? (next.user?.id ?? null)
            : null;
        const previousId =
          previous.isInitialized && previous.isAuthenticated
            ? (previous.user?.id ?? null)
            : null;

        if (nextId !== previousId) {
          get().clearNotifications();
        }
      });
    }

    // ======================================
    // RESOLVE CURRENT SESSION
    // ======================================
    function getSession(): StoreSession | null {
      subscribeToAuth();
      const userId = getAuthenticatedUserId();
      if (ownerId !== userId) {
        invalidateSession();
        ownerId = userId;
        set({ ...initialState, ownerUserId: userId });
      }

      return userId
        ? {
            userId,
            version: storeVersion,
          }
        : null;
    }

    // ======================================
    // DEBOUNCED SERVER REFRESH
    // ======================================

    function scheduleRefresh(session: StoreSession) {
      if (!isCurrentSession(session)) return;
      // Coalesce events without indefinitely postponing refresh during
      // continuous traffic. Do not reuse an already in-flight snapshot.
      if (refreshTimer !== null) return;

      refreshTimer = setTimeout(() => {
        refreshTimer = null;
        if (!isCurrentSession(session)) return;
        if (pendingFetch) {
          scheduleRefresh(session);
          return;
        }

        void get()
          .fetchNotifications(desiredPage)
          .catch(() => undefined);
      }, REFRESH_DELAY);
    }

    return {
      ...initialState,

      // ====================================
      // FETCH NOTIFICATIONS
      // ====================================
      fetchNotifications: async (page = DEFAULT_PAGE) => {
        const session = getSession();
        if (!session) return;
        if (!Number.isSafeInteger(page) || page < 1) {
          throw new Error("Invalid notification page.");
        }

        desiredPage = page;
        // Reuse an existing request for the same page.
        if (pendingFetch?.page === page) {
          return pendingFetch.promise;
        }

        const requestId = ++fetchRequestId;
        const isValidRequest = () =>
          isCurrentSession(session) && requestId === fetchRequestId;
        set({
          loading: true,
          error: null,
        });

        const request = (async () => {
          try {
            let attempts = 0;
            while (isValidRequest()) {
              attempts += 1;
              const revision = dataRevision;
              const result = await notificationApi.getNotifications(
                page,
                DEFAULT_LIMIT,
              );

              if (!isValidRequest()) return;
              const changed = revision !== dataRevision;
              // A socket event may have updated state
              // while the REST request was in progress.
              if (changed) {
                if (attempts < MAX_FETCH_ATTEMPTS) continue;
                // Never overwrite newer socket/read updates with a stale
                // snapshot, even after exhausting immediate retries.
                set({ loading: false });
                scheduleRefresh(session);
                return;
              }

              // Reject inconsistent responses rather than exposing another
              // account's list or counts after a session change.
              if (
                !Array.isArray(result.items) ||
                result.items.some(
                  (item) => !item || item.userId !== session.userId,
                ) ||
                !Number.isSafeInteger(result.total) ||
                result.total < 0 ||
                !Number.isSafeInteger(result.unreadCount) ||
                result.unreadCount < 0 ||
                result.unreadCount > result.total ||
                result.page !== page ||
                !Number.isSafeInteger(result.limit) ||
                result.limit < 1 ||
                !Number.isSafeInteger(result.totalPages) ||
                result.totalPages < 0
              ) {
                throw new Error("Invalid notification response.");
              }

              const notifications = sortNotifications([
                ...new Map(
                  result.items.map((item) => [item.id, item]),
                ).values(),
              ]);

              notifications.forEach((item) => {
                rememberNotification(item.id);
              });

              set({
                notifications,
                unreadCount: result.unreadCount,
                total: result.total,
                page: result.page,
                limit: result.limit,
                totalPages: result.totalPages,
                loading: false,
                error: null,
              });

              return;
            }
          } catch (error) {
            if (!isValidRequest()) return;
            set({
              loading: false,
              error: getErrorMessage(error),
            });

            throw error;
          }
        })();

        pendingFetch = {
          page,
          promise: request,
        };

        try {
          await request;
        } finally {
          if (pendingFetch?.promise === request) {
            pendingFetch = null;
          }
        }
      },

      // ====================================
      // REQUEST AUTHORITATIVE REFRESH
      // ====================================

      requestRefresh: () => {
        const session = getSession();
        if (!session) return;
        // Cross-tab read events and socket reconnects invalidate
        // a snapshot that is already being loaded.
        dataRevision += 1;
        scheduleRefresh(session);
      },

      // ====================================
      // MARK SINGLE NOTIFICATION AS READ
      // ====================================

      markAsRead: async (id) => {
        const session = getSession();
        if (!session) return;
        if (typeof id !== "string" || !id.trim()) {
          throw new Error("Invalid notification ID.");
        }
        const notification = get().notifications.find((item) => item.id === id);
        if (notification?.readAt) return;

        // Prevent concurrent duplicate read requests.
        const previousRequest = pendingReads.get(id);

        if (previousRequest) {
          return previousRequest;
        }

        set({ error: null });

        const request = (async () => {
          try {
            await notificationApi.markAsRead(id);
            if (!isCurrentSession(session)) return;
            dataRevision += 1;

            // Use authoritative database read status
            // instead of guessing readAt or unreadCount.
            await get()
              .fetchNotifications(desiredPage)
              .catch(() => scheduleRefresh(session));
          } catch (error) {
            if (!isCurrentSession(session)) return;

            set({
              error: getErrorMessage(error),
            });

            throw error;
          }
        })();

        pendingReads.set(id, request);

        try {
          await request;
        } finally {
          if (pendingReads.get(id) === request) {
            pendingReads.delete(id);
          }
        }
      },

      // ====================================
      // MARK ALL NOTIFICATIONS AS READ
      // ====================================

      markAllAsRead: async () => {
        const session = getSession();
        if (!session) return;
        if (pendingMarkAll) {
          return pendingMarkAll;
        }
        set({ error: null });
        const request = (async () => {
          try {
            await notificationApi.markAllAsRead();
            if (!isCurrentSession(session)) return;

            dataRevision += 1;

            // New notifications may have arrived
            // during the mark-all request.
            await get()
              .fetchNotifications(desiredPage)
              .catch(() => scheduleRefresh(session));
          } catch (error) {
            if (!isCurrentSession(session)) return;

            set({
              error: getErrorMessage(error),
            });

            throw error;
          }
        })();
        pendingMarkAll = request;
        try {
          await request;
        } finally {
          if (pendingMarkAll === request) {
            pendingMarkAll = null;
          }
        }
      },

      // ====================================
      // SET NOTIFICATIONS
      // ====================================

      setNotifications: (items) => {
        const session = getSession();
        if (!session) return;
        const uniqueItems = new Map<string, Notification>();

        for (const item of items) {
          if (item.userId !== session.userId) {
            continue;
          }
          uniqueItems.set(item.id, item);
          rememberNotification(item.id);
        }

        dataRevision += 1;

        set({
          notifications: sortNotifications([...uniqueItems.values()]),
        });

        scheduleRefresh(session);
      },

      // ====================================
      // ADD REAL-TIME NOTIFICATION
      // ====================================

      addNotification: (notification) => {
        const session = getSession();
        if (!session) return;

        // Always restrict state to the signed-in user.
        if (
          !notification ||
          notification.userId !== session.userId ||
          typeof notification.id !== "string" ||
          !notification.id.trim() ||
          typeof notification.type !== "string" ||
          typeof notification.title !== "string" ||
          typeof notification.body !== "string" ||
          typeof notification.createdAt !== "string" ||
          !Number.isFinite(Date.parse(notification.createdAt)) ||
          (notification.readAt !== null &&
            (typeof notification.readAt !== "string" ||
              !Number.isFinite(Date.parse(notification.readAt))))
        ) {
          return;
        }
        const state = get();
        const exists =
          seenNotificationIds.has(notification.id) ||
          state.notifications.some((item) => item.id === notification.id);

        if (exists) {
          // Keep the server snapshot authoritative.
          scheduleRefresh(session);
          return;
        }
        rememberNotification(notification.id);
        dataRevision += 1;

        set((previous) => {
          const total = previous.total + 1;
          const limit = previous.limit || DEFAULT_LIMIT;

          return {
            notifications:
              previous.page === DEFAULT_PAGE
                ? sortNotifications([
                    notification,
                    ...previous.notifications,
                  ]).slice(0, limit)
                : previous.notifications,
            total,
            totalPages: Math.ceil(total / limit),
            unreadCount: notification.readAt
              ? previous.unreadCount
              : previous.unreadCount + 1,
          };
        });

        // Correct counts using the database snapshot,
        // including late or out-of-order socket events.
        scheduleRefresh(session);
      },

      // ====================================
      // CLEAR NOTIFICATIONS
      // ====================================

      clearNotifications: () => {
        invalidateSession();
        ownerId = null;
        set({
          ...initialState,
        });
      },

      // ====================================
      // CLEAR ERROR
      // ====================================

      clearError: () => {
        set({
          error: null,
        });
      },
    };
  },
);

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useNotificationStore;
