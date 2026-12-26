import { create } from "zustand";
import axios from "axios";

import { useAuthStore } from "@/modules/auth/auth.store";
import messagingApi from "./messaging.api";

import type {
  Conversation,
  Message,
  SendMessagePayload,
  MessagePagination,
} from "./messaging.types";

const PAGE_SIZE = 30;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_SEEN_MESSAGES = 4000;
const LIST_REFRESH_DELAY = 200;

interface MessagingStore {
  conversations: Conversation[];
  messages: Message[];
  activeConversation: Conversation | null;
  pagination: MessagePagination | null;
  loadingConversations: boolean;
  loadingMessages: boolean;
  sending: boolean;
  error: string | null;
  typingUserId: string | null;

  fetchConversations: () => Promise<void>;
  fetchMessages: (conversationId: string, page?: number) => Promise<void>;
  sendMessage: (
    conversationId: string,
    payload: SendMessagePayload,
  ) => Promise<Message>;
  markAsRead: (conversationId: string) => Promise<void>;
  refreshReadReceipts: (conversationId: string) => Promise<void>;
  setActiveConversation: (conversation: Conversation | null) => void;
  addMessage: (message: Message, currentUserId?: string) => void;
  setTypingUser: (userId: string | null) => void;
  clearMessages: () => void;
  clearError: () => void;
  resetStore: () => void;
}

const initialState = {
  conversations: [] as Conversation[],
  messages: [] as Message[],
  activeConversation: null as Conversation | null,
  pagination: null as MessagePagination | null,
  loadingConversations: false,
  loadingMessages: false,
  sending: false,
  error: null as string | null,
  typingUserId: null as string | null,
};

type Session = { userId: string; version: number };

let ownerId: string | null = null;
let storeVersion = 0;
let messageGeneration = 0;
let listRevision = 0;
let listRequest: Promise<void> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;

const pageRequests = new Map<number, Promise<void>>();
const loadedPages = new Set<number>();
const seenMessageIds = new Set<string>();
const readRequests = new Map<string, Promise<void>>();
const pendingReadAgain = new Set<string>();

function authenticatedUserId(): string | null {
  const auth = useAuthStore.getState();
  return auth.isAuthenticated ? auth.user?.id || null : null;
}

function isCurrentSession(session: Session): boolean {
  return (
    ownerId === session.userId &&
    storeVersion === session.version &&
    authenticatedUserId() === session.userId
  );
}

function invalidateMessageRequests(): void {
  messageGeneration += 1;
  pageRequests.clear();
  loadedPages.clear();
}

function invalidateSession(): void {
  storeVersion += 1;
  listRevision += 1;
  listRequest = null;
  invalidateMessageRequests();
  seenMessageIds.clear();
  readRequests.clear();
  pendingReadAgain.clear();

  if (refreshTimer !== null) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

function rememberMessage(id: string): void {
  if (seenMessageIds.has(id)) return;

  seenMessageIds.add(id);

  if (seenMessageIds.size > MAX_SEEN_MESSAGES) {
    const oldest = seenMessageIds.values().next().value;
    if (oldest !== undefined) seenMessageIds.delete(oldest);
  }
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }

  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function isMember(conversation: Conversation, userId: string): boolean {
  return conversation.participants.some((item) => item.userId === userId);
}

function compareMessages(a: Message, b: Message): number {
  return (
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() ||
    a.id.localeCompare(b.id)
  );
}

function sortConversations(items: Conversation[]): Conversation[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime() ||
      b.id.localeCompare(a.id),
  );
}

function mergeMessage(
  previous: Message | undefined,
  incoming: Message,
): Message {
  if (!previous) return incoming;

  return {
    ...previous,
    ...incoming,
    sender: incoming.sender ?? previous.sender,
    // A stale REST response must not undo a confirmed read receipt.
    readAt: previous.readAt ?? incoming.readAt,
  };
}

function mergeMessages(previous: Message[], incoming: Message[]): Message[] {
  const byId = new Map(previous.map((message) => [message.id, message]));

  for (const message of incoming) {
    byId.set(message.id, mergeMessage(byId.get(message.id), message));
  }

  return [...byId.values()].sort(compareMessages);
}

export const useMessagingStore = create<MessagingStore>((set, get) => {
  // Scope requests at invocation time. No top-level auth-store subscription,
  // so auth actions may safely call resetStore on logout/account replacement.
  function session(): Session | null {
    const userId = authenticatedUserId();

    if (ownerId !== userId) {
      invalidateSession();
      ownerId = userId;
      set({ ...initialState });
    }

    return userId ? { userId, version: storeVersion } : null;
  }

  function scheduleListRefresh(current: Session): void {
    if (!isCurrentSession(current)) return;

    if (refreshTimer !== null) clearTimeout(refreshTimer);

    refreshTimer = setTimeout(() => {
      refreshTimer = null;
      if (isCurrentSession(current)) {
        void get()
          .fetchConversations()
          .catch(() => undefined);
      }
    }, LIST_REFRESH_DELAY);
  }

  return {
    ...initialState,

    // ======================================
    // CONVERSATION SNAPSHOT
    // ======================================

    fetchConversations: async () => {
      const current = session();
      if (!current) throw new Error("Authentication required");

      if (listRequest) return listRequest;

      set({ loadingConversations: true, error: null });

      const request = (async () => {
        try {
          // Repeat a snapshot invalidated by incoming socket events or reads.
          // Concurrent callers share this request rather than overwriting it.
          let attempts = 0;

          while (isCurrentSession(current)) {
            attempts += 1;
            const revision = listRevision;
            const items = await messagingApi.getConversations();

            if (!isCurrentSession(current)) return;
            const changed = revision !== listRevision;
            if (changed && attempts < 3) continue;

            const previous = get();
            const oldById = new Map(
              previous.conversations.map((item) => [item.id, item]),
            );

            const conversations = sortConversations(
              items
                .filter((item) => isMember(item, current.userId))
                .map((item) => {
                  if (item.lastMessage) rememberMessage(item.lastMessage.id);

                  const old = oldById.get(item.id);
                  const oldLast = old?.lastMessage;

                  // Under sustained traffic, preserve a newer live message
                  // and schedule another snapshot instead of retrying forever.
                  if (
                    changed &&
                    oldLast &&
                    (!item.lastMessage ||
                      compareMessages(oldLast, item.lastMessage) > 0)
                  ) {
                    return {
                      ...item,
                      lastMessage: oldLast,
                      unreadCount: old?.unreadCount ?? item.unreadCount,
                      updatedAt: old?.updatedAt ?? item.updatedAt,
                    };
                  }

                  return {
                    ...item,
                    lastMessage:
                      item.lastMessage && oldLast?.id === item.lastMessage.id
                        ? mergeMessage(oldLast, item.lastMessage)
                        : (item.lastMessage ?? null),
                  };
                }),
            );

            const activeId = previous.activeConversation?.id;
            const activeConversation =
              conversations.find((item) => item.id === activeId) ?? null;
            const removedActive = Boolean(activeId && !activeConversation);

            if (removedActive) invalidateMessageRequests();

            set({
              conversations,
              activeConversation,
              loadingConversations: false,
              ...(removedActive
                ? {
                    messages: [],
                    pagination: null,
                    loadingMessages: false,
                    typingUserId: null,
                  }
                : {}),
            });

            if (changed) scheduleListRefresh(current);
            return;
          }
        } catch (error) {
          if (!isCurrentSession(current)) return;
          set({ loadingConversations: false, error: getErrorMessage(error) });
          throw error;
        }
      })();

      listRequest = request;

      try {
        await request;
      } finally {
        if (listRequest === request) listRequest = null;
      }
    },

    // ======================================
    // MESSAGE HISTORY
    // ======================================

    fetchMessages: async (conversationId, page = 1) => {
      const current = session();
      const active = get().activeConversation;

      if (!current || !active || active.id !== conversationId) return;
      if (!isMember(active, current.userId)) return;

      if (!Number.isSafeInteger(page) || page < 1) {
        throw new Error("Invalid message page.");
      }

      const existingRequest = pageRequests.get(page);
      if (existingRequest) return existingRequest;

      const generation = messageGeneration;
      const valid = () =>
        isCurrentSession(current) &&
        generation === messageGeneration &&
        get().activeConversation?.id === conversationId;

      set({ loadingMessages: true, error: null });

      const request = (async () => {
        try {
          const result = await messagingApi.getMessages(
            conversationId,
            page,
            PAGE_SIZE,
          );

          if (!valid()) return;

          const incoming = result.items.filter(
            (message) => message.conversationId === conversationId,
          );

          incoming.forEach((message) => rememberMessage(message.id));
          loadedPages.add(page);

          set((state) => ({
            messages: mergeMessages(state.messages, incoming),
            pagination: {
              page: Math.max(...loadedPages),
              limit: result.limit,
              total: result.total,
              totalPages: result.totalPages,
            },
          }));
        } catch (error) {
          if (!valid()) return;
          set({ error: getErrorMessage(error) });
          throw error;
        }
      })();

      pageRequests.set(page, request);

      try {
        await request;
      } finally {
        if (pageRequests.get(page) === request) {
          pageRequests.delete(page);
          if (valid()) set({ loadingMessages: pageRequests.size > 0 });
        }
      }
    },

    // ======================================
    // SEND MESSAGE
    // ======================================

    sendMessage: async (conversationId, payload) => {
      const current = session();
      const active = get().activeConversation;

      if (!current || active?.id !== conversationId) {
        throw new Error("Conversation is not active.");
      }

      if (!isMember(active, current.userId)) {
        throw new Error("You do not have access to this conversation.");
      }

      if (get().sending) {
        throw new Error("A message is already being sent.");
      }

      const body = payload.body.trim();

      if (!body) throw new Error("Message cannot be empty.");
      if (body.length > MAX_MESSAGE_LENGTH) {
        throw new Error(
          `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
        );
      }

      set({ sending: true, error: null });

      try {
        const message = await messagingApi.sendMessage(conversationId, {
          body,
        });

        if (
          !isCurrentSession(current) ||
          message.senderId !== current.userId ||
          message.conversationId !== conversationId
        ) {
          throw new Error(
            "Authentication session or conversation has changed.",
          );
        }

        get().addMessage(message, current.userId);

        return message;
      } catch (error) {
        if (
          isCurrentSession(current) &&
          get().activeConversation?.id === conversationId
        ) {
          set({ error: getErrorMessage(error) });
        }
        throw error;
      } finally {
        if (isCurrentSession(current)) set({ sending: false });
      }
    },

    // ======================================
    // MARK CONVERSATION AS READ
    // ======================================

    markAsRead: async (conversationId) => {
      const current = session();
      const active = get().activeConversation;

      if (!current || active?.id !== conversationId) return;
      if (!isMember(active, current.userId)) return;

      const previousRequest = readRequests.get(conversationId);

      if (previousRequest) {
        pendingReadAgain.add(conversationId);
        return previousRequest;
      }

      const request = (async () => {
        try {
          do {
            pendingReadAgain.delete(conversationId);

            if (
              !isCurrentSession(current) ||
              get().activeConversation?.id !== conversationId
            )
              return;

            await messagingApi.markAsRead(conversationId);

            if (!isCurrentSession(current)) return;

            // Never set unreadCount to zero blindly: new messages may have arrived.
            listRevision += 1;
            await get()
              .fetchConversations()
              .catch(() => undefined);
          } while (pendingReadAgain.has(conversationId));
        } catch (error) {
          if (!isCurrentSession(current)) return;
          if (get().activeConversation?.id === conversationId) {
            set({ error: getErrorMessage(error) });
          }
          throw error;
        }
      })();

      readRequests.set(conversationId, request);

      try {
        await request;
      } finally {
        if (readRequests.get(conversationId) === request) {
          readRequests.delete(conversationId);
          pendingReadAgain.delete(conversationId);
        }
      }
    },

    // Read-events invalidate the REST snapshot rather than guessing timestamps.
    refreshReadReceipts: async (conversationId) => {
      const current = session();
      if (!current) return;

      listRevision += 1;
      scheduleListRefresh(current);

      if (get().activeConversation?.id !== conversationId) return;

      const generation = messageGeneration;
      const pages = [...new Set([1, ...loadedPages])].sort((a, b) => a - b);

      for (const page of pages) {
        const outstanding = pageRequests.get(page);
        if (outstanding) await outstanding.catch(() => undefined);

        if (
          !isCurrentSession(current) ||
          generation !== messageGeneration ||
          get().activeConversation?.id !== conversationId
        )
          return;

        await get().fetchMessages(conversationId, page);
      }
    },

    // ======================================
    // ACTIVE CONVERSATION
    // ======================================

    setActiveConversation: (conversation) => {
      const current = session();

      if (!current) return;

      const state = get();
      const next = conversation
        ? (state.conversations.find((item) => item.id === conversation.id) ??
          null)
        : null;

      if (conversation && (!next || !isMember(next, current.userId))) return;

      if (state.activeConversation?.id === next?.id) {
        if (state.activeConversation !== next)
          set({ activeConversation: next });
        return;
      }

      invalidateMessageRequests();

      set({
        activeConversation: next,
        messages: [],
        pagination: null,
        loadingMessages: false,
        typingUserId: null,
        error: null,
      });
    },

    // ======================================
    // REAL-TIME MESSAGE
    // ======================================

    addMessage: (message, currentUserId) => {
      const current = session();

      if (!current || (currentUserId && currentUserId !== current.userId))
        return;

      const state = get();
      const conversation = state.conversations.find(
        (item) => item.id === message.conversationId,
      );

      if (!conversation || !isMember(conversation, current.userId)) {
        scheduleListRefresh(current);
        return;
      }

      const isActive = state.activeConversation?.id === message.conversationId;
      const previous = isActive
        ? state.messages.find((item) => item.id === message.id)
        : undefined;
      const last = conversation.lastMessage;
      const duplicate =
        seenMessageIds.has(message.id) ||
        Boolean(previous) ||
        last?.id === message.id;
      const nextMessage = mergeMessage(
        previous ?? (last?.id === message.id ? last : undefined),
        message,
      );
      const isLatest = !last || compareMessages(nextMessage, last) >= 0;

      rememberMessage(message.id);

      const updated: Conversation = {
        ...conversation,
        lastMessage: isLatest ? nextMessage : last,
        updatedAt:
          isLatest &&
          new Date(nextMessage.createdAt) > new Date(conversation.updatedAt)
            ? nextMessage.createdAt
            : conversation.updatedAt,
        unreadCount:
          (conversation.unreadCount ?? 0) +
          (!duplicate &&
          isLatest &&
          nextMessage.senderId !== current.userId &&
          !nextMessage.readAt
            ? 1
            : 0),
      };

      const conversations = sortConversations(
        state.conversations.map((item) =>
          item.id === updated.id ? updated : item,
        ),
      );

      set({
        conversations,
        activeConversation: isActive ? updated : state.activeConversation,
        messages: isActive
          ? mergeMessages(state.messages, [nextMessage])
          : state.messages,
      });

      if (!duplicate) listRevision += 1;
      // The REST snapshot provides authoritative counts for out-of-order events.
      scheduleListRefresh(current);
    },

    setTypingUser: (userId) => {
      const current = session();
      if (!current) return;

      const active = get().activeConversation;

      set({
        typingUserId:
          userId &&
          active &&
          userId !== current.userId &&
          isMember(active, userId)
            ? userId
            : null,
      });
    },

    clearMessages: () => {
      invalidateMessageRequests();
      set({
        messages: [],
        pagination: null,
        loadingMessages: false,
        typingUserId: null,
        error: null,
      });
    },

    clearError: () => set({ error: null }),

    resetStore: () => {
      invalidateSession();
      ownerId = null;
      set({ ...initialState });
    },
  };
});

export default useMessagingStore;
