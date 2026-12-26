"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ChevronUp,
  Loader2,
  MessageCircle,
  RefreshCw,
  WifiOff,
} from "lucide-react";

import apiClient from "@/lib/axios";
import {
  getSocketUserId,
  isSocketConnected,
  subscribeSocketStatus,
} from "@/lib/socket";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useMessagingStore } from "@/modules/messaging/messaging.store";
import type { Conversation } from "@/modules/messaging/messaging.types";

import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import TypingIndicator from "./TypingIndicator";

const SCROLL_THRESHOLD = 120;
const TIME_ZONE = "Asia/Dhaka";

const dateKeyFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});
const dateLabelFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

interface ChatWindowProps {
  conversation: Conversation;
  currentUserId: string;
  typingUserId: string | null;
}

interface ScrollAnchor {
  id: string;
  offset: number;
}

function getDateKey(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? dateKeyFormatter.format(date)
    : "unknown";
}

function formatDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "Unknown date";

  const now = new Date();
  const yesterday = new Date(now.getTime() - 86_400_000);
  const key = dateKeyFormatter.format(date);
  if (key === dateKeyFormatter.format(now)) return "Today";
  if (key === dateKeyFormatter.format(yesterday)) return "Yesterday";
  return dateLabelFormatter.format(date);
}

function formatRole(role?: string) {
  switch (role) {
    case "CLIENT":
      return "Client";
    case "EMPLOYEE":
      return "Professional";
    case "ADMIN":
      return "Administrator";
    default:
      return "User";
  }
}

function resolveAvatarUrl(value?: string | null): string | null {
  const url = value?.trim();
  if (!url) return null;

  try {
    if (/^https?:\/\//i.test(url)) {
      const parsed = new URL(url);
      return parsed.username || parsed.password ? null : parsed.href;
    }
    if (
      url.startsWith("//") ||
      url.includes("\\") ||
      /^[a-z][a-z\d+.-]*:/i.test(url)
    ) {
      return null;
    }

    const base =
      apiClient.defaults.baseURL || process.env.NEXT_PUBLIC_API_URL || "";
    const path = `/${url.replace(/^\/+/, "")}`;

    return /^https?:\/\//i.test(base)
      ? new URL(path, new URL(base).origin).href
      : path;
  } catch {
    return null;
  }
}

function ChatAvatar({ name, src }: { name: string; src: string | null }) {
  const [failed, setFailed] = useState(false);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => Array.from(part)[0]?.toUpperCase() ?? "")
      .join("") || "U";

  return (
    <div
      aria-hidden="true"
      className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200/40 sm:size-12"
    >
      {initials}
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={48}
          height={48}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}

function getErrorMessage(error: unknown) {
  const message = useMessagingStore.getState().error;
  return (
    message ||
    (error instanceof Error
      ? error.message
      : "Unable to load messages. Please try again.")
  );
}

function captureAnchor(container: HTMLDivElement): ScrollAnchor | null {
  const top = container.getBoundingClientRect().top;
  const elements = container.querySelectorAll<HTMLElement>("[data-message-id]");

  for (const element of elements) {
    const rect = element.getBoundingClientRect();
    if (rect.bottom > top && element.dataset.messageId) {
      return { id: element.dataset.messageId, offset: rect.top - top };
    }
  }
  return null;
}

function restoreAnchor(container: HTMLDivElement, anchor: ScrollAnchor) {
  const target = Array.from(
    container.querySelectorAll<HTMLElement>("[data-message-id]"),
  ).find((element) => element.dataset.messageId === anchor.id);

  if (!target) return;
  const offset =
    target.getBoundingClientRect().top - container.getBoundingClientRect().top;
  container.scrollTop += offset - anchor.offset;
}

export default function ChatWindow(props: ChatWindowProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const activeId = useMessagingStore((state) => state.activeConversation?.id);

  if (
    !authenticated ||
    userId !== props.currentUserId ||
    activeId !== props.conversation.id ||
    !props.conversation.participants.some(
      (participant) => participant.userId === userId,
    )
  ) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Conversation unavailable.</p>
        <Link
          href="/dashboard/messages"
          className="mt-4 inline-flex text-sm font-semibold text-indigo-600 hover:underline"
        >
          Back to messages
        </Link>
      </section>
    );
  }

  return (
    <ChatContent
      key={`${props.currentUserId}:${props.conversation.id}`}
      {...props}
    />
  );
}

function ChatContent({
  conversation,
  currentUserId,
  typingUserId,
}: ChatWindowProps) {
  const messages = useMessagingStore((state) => state.messages);
  const pagination = useMessagingStore((state) => state.pagination);
  const loadingMessages = useMessagingStore((state) => state.loadingMessages);
  const fetchMessages = useMessagingStore((state) => state.fetchMessages);

  const connected = useSyncExternalStore(
    subscribeSocketStatus,
    () => isSocketConnected() && getSocketUserId() === currentUserId,
    () => false,
  );

  const [initialError, setInitialError] = useState<string | null>(null);
  const [olderError, setOlderError] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);

  const scrollRef = useRef<HTMLDivElement>(null);
  const olderBusyRef = useRef(false);
  const nearBottomRef = useRef(true);
  const anchorRef = useRef<ScrollAnchor | null>(null);
  const previousRef = useRef<{
    first: string | null;
    last: string | null;
    page: number;
  }>({
    first: null,
    last: null,
    page: 0,
  });

  const chatMessages = useMemo(
    () =>
      messages.filter((message) => message.conversationId === conversation.id),
    [messages, conversation.id],
  );
  const firstId = chatMessages[0]?.id ?? null;
  const lastMessage = chatMessages[chatMessages.length - 1];
  const lastId = lastMessage?.id ?? null;
  const lastSenderId = lastMessage?.senderId;
  const page = pagination?.page ?? 0;
  const hasOlder = pagination !== null && page < pagination.totalPages;

  const otherUser = conversation.participants.find(
    (participant) => participant.userId !== currentUserId,
  )?.user;
  const name = otherUser?.name?.trim() || "Conversation";
  const avatar = resolveAvatarUrl(otherUser?.avatarUrl);
  const headline = otherUser?.profile?.headline?.trim();
  const isTyping = Boolean(
    typingUserId &&
    typingUserId !== currentUserId &&
    conversation.participants.some(
      (participant) => participant.userId === typingUserId,
    ),
  );

  // The real-time hook also fetches page 1; the store coalesces concurrent requests.
  // This local request gives the history panel a dedicated retry/error state.
  useEffect(() => {
    let disposed = false;

    void fetchMessages(conversation.id, 1)
      .then(() => {
        // The socket hook handles initial reads. A successful manual retry
        // also reconciles unread status, only in an authorized foreground chat.
        if (
          disposed ||
          retryAttempt === 0 ||
          document.visibilityState !== "visible" ||
          !document.hasFocus()
        )
          return;

        const auth = useAuthStore.getState();
        const state = useMessagingStore.getState();
        if (
          !auth.isAuthenticated ||
          auth.user?.id !== currentUserId ||
          state.activeConversation?.id !== conversation.id
        )
          return;

        const hasUnread =
          (state.activeConversation.unreadCount ?? 0) > 0 ||
          state.messages.some(
            (message) =>
              message.conversationId === conversation.id &&
              message.senderId !== currentUserId &&
              !message.readAt,
          );
        if (hasUnread)
          void state.markAsRead(conversation.id).catch(() => undefined);
      })
      .catch((error: unknown) => {
        if (!disposed) setInitialError(getErrorMessage(error));
      });

    return () => {
      disposed = true;
    };
  }, [conversation.id, currentUserId, fetchMessages, retryAttempt]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "auto") => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior });
    nearBottomRef.current = true;
    setIsAtBottom(true);
  }, []);

  const syncScrollPosition = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const distance =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const atBottom = distance <= SCROLL_THRESHOLD;
    nearBottomRef.current = atBottom;
    setIsAtBottom(atBottom);
  }, []);

  function handleScroll() {
    syncScrollPosition();

    // If the user scrolls during the request, preserve their new reading position.
    if (olderBusyRef.current && scrollRef.current) {
      anchorRef.current = captureAnchor(scrollRef.current);
    }
  }

  useLayoutEffect(() => {
    const previous = previousRef.current;
    const container = scrollRef.current;
    const appended = Boolean(lastId && previous.last !== lastId);
    const historyChanged = previous.first !== firstId || previous.page !== page;

    if (container) {
      if (
        lastId &&
        (!previous.last ||
          (previous.page === 0 && page > 0 && nearBottomRef.current) ||
          (appended && lastSenderId === currentUserId))
      ) {
        anchorRef.current = null;
        scrollToBottom();
      } else if (historyChanged && anchorRef.current) {
        restoreAnchor(container, anchorRef.current);
        anchorRef.current = null;
        syncScrollPosition();
      } else if (appended && nearBottomRef.current) {
        scrollToBottom();
      } else {
        syncScrollPosition();
      }
    }

    previousRef.current = { first: firstId, last: lastId, page };
  }, [
    firstId,
    lastId,
    lastSenderId,
    page,
    currentUserId,
    scrollToBottom,
    syncScrollPosition,
  ]);

  useLayoutEffect(() => {
    if (isTyping && nearBottomRef.current) scrollToBottom();
  }, [isTyping, scrollToBottom]);

  async function loadOlder() {
    const state = useMessagingStore.getState();
    const current = state.pagination;

    if (
      olderBusyRef.current ||
      state.loadingMessages ||
      state.activeConversation?.id !== conversation.id ||
      !current ||
      current.page >= current.totalPages
    )
      return;

    olderBusyRef.current = true;
    setLoadingOlder(true);
    setOlderError(null);

    if (scrollRef.current) anchorRef.current = captureAnchor(scrollRef.current);

    try {
      await fetchMessages(conversation.id, current.page + 1);
    } catch (error) {
      if (
        useMessagingStore.getState().activeConversation?.id === conversation.id
      ) {
        setOlderError(getErrorMessage(error));
      }
      anchorRef.current = null;
    } finally {
      olderBusyRef.current = false;
      setLoadingOlder(false);
    }
  }

  function retryHistory() {
    setInitialError(null);
    setRetryAttempt((attempt) => attempt + 1);
  }

  function jumpToLatest() {
    anchorRef.current = null;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    scrollToBottom(reducedMotion ? "auto" : "smooth");
  }

  const initialLoading =
    pagination === null && !initialError && chatMessages.length === 0;
  const initialFailed = pagination === null && Boolean(initialError);
  const empty = pagination !== null && chatMessages.length === 0;

  return (
    <section
      aria-label={`Conversation with ${name}`}
      className="flex h-[calc(100dvh-140px)] min-h-[360px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-100 bg-white px-3 py-3.5 sm:gap-4 sm:px-5 sm:py-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <Link
            href="/dashboard/messages"
            aria-label="Back to conversations"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <ChatAvatar key={avatar ?? "initials"} src={avatar} name={name} />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-base">
              {name}
            </h2>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {formatRole(otherUser?.role)}
              {headline ? ` · ${headline}` : ""}
            </p>
          </div>
        </div>

        <div
          role="status"
          className="flex shrink-0 items-center gap-1.5 text-xs font-medium"
        >
          {connected ? (
            <>
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-emerald-500"
              />
              <span className="sr-only text-emerald-700 sm:not-sr-only">
                Live connection
              </span>
            </>
          ) : (
            <>
              <WifiOff
                size={16}
                aria-hidden="true"
                className="text-amber-600"
              />
              <span className="sr-only sm:not-sr-only text-amber-700">
                Live updates offline
              </span>
            </>
          )}
        </div>
      </header>

      {!connected && (
        <div className="shrink-0 border-b border-amber-100 bg-amber-50 px-4 py-2 text-center text-xs leading-5 text-amber-800">
          Live updates are temporarily unavailable. You can still send messages
          if the server is reachable.
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          role="region"
          aria-label="Message history"
          tabIndex={0}
          className="absolute inset-0 overflow-y-auto overscroll-contain bg-slate-50/90 px-3 py-4 [overflow-anchor:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:px-6 sm:py-5"
        >
          <div className="flex min-h-full flex-col">
            {hasOlder && (
              <div className="mb-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => void loadOlder()}
                  disabled={loadingOlder || loadingMessages}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 shadow-sm transition hover:border-indigo-200 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  {loadingOlder ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <ChevronUp size={16} />
                  )}
                  {loadingOlder
                    ? "Loading older messages..."
                    : "Load older messages"}
                </button>
              </div>
            )}

            {olderError && (
              <div
                role="alert"
                className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <p>{olderError}</p>
                {hasOlder && (
                  <button
                    type="button"
                    disabled={loadingMessages || loadingOlder}
                    onClick={() => void loadOlder()}
                    className="font-semibold underline underline-offset-2 disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {initialLoading ? (
              <div
                role="status"
                className="space-y-5 py-8 motion-safe:animate-pulse"
              >
                <span className="sr-only">Loading conversation...</span>
                <div className="h-6 w-24 self-center rounded-full bg-slate-200 mx-auto" />
                {[false, true, false, true].map((mine, index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`h-16 w-[65%] max-w-xs rounded-2xl ${mine ? "bg-indigo-100" : "bg-white border border-slate-200"}`}
                    />
                  </div>
                ))}
              </div>
            ) : initialFailed ? (
              <div
                role="alert"
                className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center"
              >
                <AlertCircle
                  size={30}
                  aria-hidden="true"
                  className="text-red-500"
                />
                <h3 className="mt-3 font-bold text-slate-900">
                  Unable to load messages
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-600">
                  {initialError}
                </p>
                <button
                  type="button"
                  onClick={retryHistory}
                  disabled={loadingMessages}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <RefreshCw size={15} /> Try again
                </button>
              </div>
            ) : empty ? (
              <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
                <div className="flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                  <MessageCircle
                    size={32}
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  Start a conversation
                </h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">
                  Send your first message to {name}.
                </p>
              </div>
            ) : null}

            {chatMessages.length > 0 && (
              <div className="mt-auto space-y-3">
                {chatMessages.map((message, index) => {
                  const previous = chatMessages[index - 1];
                  const showDate =
                    !previous ||
                    getDateKey(previous.createdAt) !==
                      getDateKey(message.createdAt);

                  return (
                    <div key={message.id} data-message-id={message.id}>
                      {showDate && (
                        <div className="my-5 flex items-center justify-center gap-3">
                          <div className="h-px flex-1 bg-slate-200" />
                          <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
                            {formatDate(message.createdAt)}
                          </span>
                          <div className="h-px flex-1 bg-slate-200" />
                        </div>
                      )}
                      <MessageBubble
                        message={message}
                        currentUserId={currentUserId}
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {isTyping && (
              <div className="mt-3">
                <TypingIndicator visible />
              </div>
            )}
          </div>
        </div>

        {!isAtBottom && chatMessages.length > 0 && (
          <button
            type="button"
            onClick={jumpToLatest}
            aria-label="Scroll to latest messages"
            className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-3.5 py-2.5 text-xs font-semibold text-indigo-700 shadow-lg shadow-slate-200/70 hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ArrowDown size={16} aria-hidden="true" /> Latest messages
          </button>
        )}
      </div>

      <div className="shrink-0">
        <MessageInput conversationId={conversation.id} />
      </div>
    </section>
  );
}
