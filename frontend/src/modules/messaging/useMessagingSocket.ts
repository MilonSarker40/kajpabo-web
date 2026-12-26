"use client";

import { useEffect } from "react";

import { connectSocket, getSocket, getSocketUserId } from "@/lib/socket";
import { useAuthStore } from "@/modules/auth/auth.store";

import { useMessagingStore } from "./messaging.store";

import type {
  Message,
  MessageReadEvent,
  TypingEvent,
  MessagingSocketError,
} from "./messaging.types";

const TYPING_TIMEOUT = 4000;
const READ_DELAY = 300;
const RECEIPT_REFRESH_DELAY = 250;
const OFFLINE_REFRESH_INTERVAL = 15_000;

interface UseMessagingSocketProps {
  conversationId?: string;
  currentUserId?: string;
}

function isVisibleAndFocused(): boolean {
  return document.visibilityState === "visible" && document.hasFocus();
}

function isMessage(value: Message): boolean {
  return Boolean(
    value &&
    typeof value.id === "string" &&
    typeof value.conversationId === "string" &&
    typeof value.senderId === "string" &&
    typeof value.body === "string" &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    (value.readAt === null || typeof value.readAt === "string"),
  );
}

export function useMessagingSocket({
  conversationId,
  currentUserId,
}: UseMessagingSocketProps): void {
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const authenticatedUserId = useAuthStore((state) => state.user?.id);

  useEffect(() => {
    if (
      !initialized ||
      !authenticated ||
      !conversationId ||
      !currentUserId ||
      authenticatedUserId !== currentUserId
    ) {
      return;
    }

    const chatId = conversationId;
    const userId = currentUserId;

    const initial = useMessagingStore.getState().activeConversation;

    if (
      initial?.id !== chatId ||
      !initial.participants.some((item) => item.userId === userId)
    ) {
      return;
    }

    const socket = connectSocket(userId);

    let disposed = false;
    let typingTimer: ReturnType<typeof setTimeout> | null = null;
    let readTimer: ReturnType<typeof setTimeout> | null = null;
    let receiptTimer: ReturnType<typeof setTimeout> | null = null;
    let refreshingReceipts = false;
    let pendingReceiptRefresh = false;
    let synchronizing = false;

    function isCurrentSession(): boolean {
      const auth = useAuthStore.getState();

      return (
        !disposed &&
        auth.isInitialized &&
        auth.isAuthenticated &&
        auth.user?.id === userId &&
        getSocket() === socket &&
        getSocketUserId() === userId
      );
    }

    function findConversation(id: string) {
      const state = useMessagingStore.getState();

      return (
        state.conversations.find((item) => item.id === id) ??
        (state.activeConversation?.id === id ? state.activeConversation : null)
      );
    }

    function isCurrentConversation(): boolean {
      if (!isCurrentSession()) return false;

      const active = useMessagingStore.getState().activeConversation;

      return Boolean(
        active?.id === chatId &&
        active.participants.some((item) => item.userId === userId),
      );
    }

    function clearTypingTimer(): void {
      if (typingTimer !== null) {
        clearTimeout(typingTimer);
        typingTimer = null;
      }
    }

    function clearReadTimer(): void {
      if (readTimer !== null) {
        clearTimeout(readTimer);
        readTimer = null;
      }
    }

    function clearReceiptTimer(): void {
      if (receiptTimer !== null) {
        clearTimeout(receiptTimer);
        receiptTimer = null;
      }
    }

    function clearTyping(): void {
      clearTypingTimer();

      if (isCurrentConversation()) {
        useMessagingStore.getState().setTypingUser(null);
      }
    }

    function refreshList(): void {
      if (!isCurrentSession()) return;

      void useMessagingStore
        .getState()
        .fetchConversations()
        .catch(() => undefined);
    }

    // Only mark an active, foreground chat as read.
    function scheduleMarkAsRead(): void {
      clearReadTimer();

      if (!isCurrentConversation() || !isVisibleAndFocused()) return;

      readTimer = setTimeout(() => {
        readTimer = null;

        if (!isCurrentConversation() || !isVisibleAndFocused()) return;

        const store = useMessagingStore.getState();

        const hasUnread =
          (store.activeConversation?.unreadCount ?? 0) > 0 ||
          store.messages.some(
            (message) =>
              message.conversationId === chatId &&
              message.senderId !== userId &&
              !message.readAt,
          );

        if (hasUnread) {
          void store
            .markAsRead(chatId)
            .then(() => {
              // With no socket, the read event cannot refresh the local messages.
              if (!socket.connected && isCurrentConversation()) {
                scheduleReceiptRefresh();
              }
            })
            .catch(() => undefined);
        }
      }, READ_DELAY);
    }

    async function synchronizeConversation(): Promise<void> {
      if (!isCurrentConversation() || synchronizing) return;

      synchronizing = true;

      try {
        await useMessagingStore.getState().fetchMessages(chatId, 1);

        if (isCurrentConversation()) scheduleMarkAsRead();
      } catch {
        // Store retains REST errors for the existing retry UI.
      } finally {
        synchronizing = false;
      }
    }

    // Read receipts invalidate server data; do not guess read timestamps.
    function scheduleReceiptRefresh(): void {
      if (!isCurrentConversation()) return;

      if (refreshingReceipts) {
        pendingReceiptRefresh = true;
        return;
      }

      clearReceiptTimer();

      receiptTimer = setTimeout(() => {
        receiptTimer = null;
        if (!isCurrentConversation()) return;

        refreshingReceipts = true;

        void useMessagingStore
          .getState()
          .refreshReadReceipts(chatId)
          .catch(() => undefined)
          .finally(() => {
            refreshingReceipts = false;

            if (pendingReceiptRefresh && isCurrentConversation()) {
              pendingReceiptRefresh = false;
              scheduleReceiptRefresh();
            }
          });
      }, RECEIPT_REFRESH_DELAY);
    }

    function handleConnect(): void {
      if (!isCurrentConversation()) return;

      socket.emit("conversation:join", chatId);
      clearTyping();
      refreshList();

      void synchronizeConversation();

      // Reconcile read receipts that may have arrived while offline.
      scheduleReceiptRefresh();
    }

    function handleNewMessage(message: Message): void {
      if (!isCurrentSession() || !isMessage(message)) return;

      const conversation = findConversation(message.conversationId);

      if (!conversation) {
        refreshList();
        return;
      }

      if (
        !conversation.participants.some((item) => item.userId === userId) ||
        !conversation.participants.some(
          (item) => item.userId === message.senderId,
        )
      ) {
        return;
      }

      useMessagingStore.getState().addMessage(message, userId);

      if (message.conversationId !== chatId || !isCurrentConversation()) return;

      if (useMessagingStore.getState().typingUserId === message.senderId) {
        clearTyping();
      }

      if (message.senderId !== userId && !message.readAt) {
        scheduleMarkAsRead();
      }
    }

    function handleMessageRead(event: MessageReadEvent): void {
      if (
        !isCurrentSession() ||
        !event ||
        typeof event.conversationId !== "string" ||
        typeof event.readerId !== "string"
      ) {
        return;
      }

      const conversation = findConversation(event.conversationId);

      if (!conversation) {
        refreshList();
        return;
      }

      if (
        !conversation.participants.some((item) => item.userId === userId) ||
        !conversation.participants.some(
          (item) => item.userId === event.readerId,
        )
      ) {
        return;
      }

      if (event.conversationId === chatId) {
        scheduleReceiptRefresh();
      } else {
        refreshList();
      }
    }

    function handleTypingStart(event: TypingEvent): void {
      if (
        !isCurrentConversation() ||
        !event ||
        event.conversationId !== chatId ||
        typeof event.userId !== "string" ||
        event.userId === userId
      ) {
        return;
      }

      const conversation = findConversation(chatId);

      if (
        !conversation?.participants.some((item) => item.userId === event.userId)
      ) {
        return;
      }

      clearTypingTimer();

      useMessagingStore.getState().setTypingUser(event.userId);

      typingTimer = setTimeout(() => {
        typingTimer = null;

        if (
          isCurrentConversation() &&
          useMessagingStore.getState().typingUserId === event.userId
        ) {
          useMessagingStore.getState().setTypingUser(null);
        }
      }, TYPING_TIMEOUT);
    }

    function handleTypingStop(event: TypingEvent): void {
      if (
        isCurrentConversation() &&
        event?.conversationId === chatId &&
        useMessagingStore.getState().typingUserId === event.userId
      ) {
        clearTyping();
      }
    }

    function handleDisconnect(): void {
      clearReadTimer();
      clearTyping();
    }

    function handleSocketError(event: MessagingSocketError): void {
      if (isCurrentSession() && process.env.NODE_ENV === "development") {
        console.warn(
          "Messaging socket:",
          event?.message || "Socket request failed.",
        );
      }
    }

    function handleVisibilityOrFocus(): void {
      if (!isVisibleAndFocused()) {
        clearReadTimer();
        return;
      }

      if (!isCurrentConversation()) return;

      refreshList();
      void synchronizeConversation();
    }

    const offlineTimer = setInterval(() => {
      if (
        !socket.connected &&
        isCurrentConversation() &&
        isVisibleAndFocused()
      ) {
        refreshList();
        void synchronizeConversation();
      }
    }, OFFLINE_REFRESH_INTERVAL);

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("message:new", handleNewMessage);
    socket.on("message:read", handleMessageRead);
    socket.on("typing:start", handleTypingStart);
    socket.on("typing:stop", handleTypingStop);
    socket.on("socket:error", handleSocketError);

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("blur", clearReadTimer);

    if (socket.connected) {
      handleConnect();
    } else {
      refreshList();
      void synchronizeConversation();
    }

    return () => {
      clearTyping();
      disposed = true;

      clearTypingTimer();
      clearReadTimer();
      clearReceiptTimer();
      clearInterval(offlineTimer);

      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("blur", clearReadTimer);

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("message:new", handleNewMessage);
      socket.off("message:read", handleMessageRead);
      socket.off("typing:start", handleTypingStart);
      socket.off("typing:stop", handleTypingStop);
      socket.off("socket:error", handleSocketError);

      if (
        socket.connected &&
        getSocket() === socket &&
        getSocketUserId() === userId
      ) {
        socket.emit("typing:stop", chatId);
        socket.emit("conversation:leave", chatId);
      }

      // Keep the shared socket connected for notifications and other features.
    };
  }, [
    conversationId,
    currentUserId,
    initialized,
    authenticated,
    authenticatedUserId,
  ]);
}
