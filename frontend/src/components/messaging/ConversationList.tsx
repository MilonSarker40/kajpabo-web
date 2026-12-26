"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  MailOpen,
  MessagesSquare,
  RefreshCw,
  Search,
  SearchX,
  X,
} from "lucide-react";

import { connectSocket, getSocket, getSocketUserId } from "@/lib/socket";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useMessagingStore } from "@/modules/messaging/messaging.store";
import type {
  Conversation,
  Message,
  MessageReadEvent,
} from "@/modules/messaging/messaging.types";

import ConversationItem from "./ConversationItem";

const FALLBACK_INTERVAL = 15_000;
type Filter = "ALL" | "UNREAD";

interface ConversationListProps {
  currentUserId: string;
}

function unread(conversation: Conversation): number {
  return Math.max(0, conversation.unreadCount ?? 0);
}

function activityTime(conversation: Conversation): number {
  const time = Date.parse(
    conversation.lastMessage?.createdAt || conversation.updatedAt,
  );
  return Number.isFinite(time) ? time : 0;
}

function ConversationSkeleton() {
  return (
    <div role="status" className="divide-y divide-slate-100">
      <span className="sr-only">Loading conversations...</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex items-center gap-4 px-4 py-6 motion-safe:animate-pulse sm:px-6"
        >
          <div className="size-12 shrink-0 rounded-full bg-slate-100" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="h-3.5 w-28 rounded bg-slate-200 sm:w-40" />
              <div className="h-3 w-12 rounded bg-slate-100" />
            </div>
            <div className="h-3 w-2/3 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

// This component is mounted only for the authenticated account.
function Inbox({ currentUserId }: ConversationListProps) {
  const conversations = useMessagingStore((state) => state.conversations);
  const loading = useMessagingStore((state) => state.loadingConversations);
  const error = useMessagingStore((state) => state.error);
  const fetchConversations = useMessagingStore(
    (state) => state.fetchConversations,
  );

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [settled, setSettled] = useState(false);

  const refresh = useCallback(async () => {
    const auth = useAuthStore.getState();
    if (!auth.isAuthenticated || auth.user?.id !== currentUserId) return;

    try {
      await fetchConversations();
    } catch {
      // The messaging store exposes the API error.
    } finally {
      const latestAuth = useAuthStore.getState();
      if (latestAuth.isAuthenticated && latestAuth.user?.id === currentUserId) {
        setSettled(true);
      }
    }
  }, [currentUserId, fetchConversations]);

  useEffect(() => {
    let disposed = false;
    const store = useMessagingStore.getState();
    store.setActiveConversation(null);

    function isCurrentSession() {
      const auth = useAuthStore.getState();
      return (
        !disposed && auth.isAuthenticated && auth.user?.id === currentUserId
      );
    }

    function refreshIfCurrent() {
      if (isCurrentSession()) void refresh();
    }

    // The REST inbox is available even if the socket cannot connect.
    void refresh();

    let socket: ReturnType<typeof connectSocket> | null = null;
    try {
      socket = connectSocket(currentUserId);
    } catch {
      // Periodic REST synchronization remains active.
    }

    function isCurrentSocket() {
      return (
        isCurrentSession() &&
        socket !== null &&
        getSocket() === socket &&
        getSocketUserId() === currentUserId
      );
    }

    function handleMessage(message: Message) {
      if (
        !isCurrentSocket() ||
        !message ||
        typeof message.id !== "string" ||
        typeof message.conversationId !== "string" ||
        typeof message.senderId !== "string" ||
        typeof message.body !== "string" ||
        typeof message.createdAt !== "string"
      )
        return;

      // The store checks membership, deduplicates events and refreshes
      // authoritative counts, including previously unknown conversations.
      useMessagingStore.getState().addMessage(message, currentUserId);
    }

    function handleRead(event: MessageReadEvent) {
      if (
        !isCurrentSocket() ||
        !event ||
        typeof event.conversationId !== "string" ||
        typeof event.readerId !== "string"
      )
        return;

      const state = useMessagingStore.getState();
      // Read events also invalidate counts on other tabs.
      void state
        .refreshReadReceipts(event.conversationId)
        .catch(() => undefined);
    }

    function handleReconnect() {
      if (isCurrentSocket()) refreshIfCurrent();
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") refreshIfCurrent();
    }

    socket?.on("message:new", handleMessage);
    socket?.on("message:read", handleRead);
    socket?.on("connect", handleReconnect);
    window.addEventListener("focus", refreshIfCurrent);
    window.addEventListener("online", refreshIfCurrent);
    document.addEventListener("visibilitychange", handleVisibility);

    const timer = window.setInterval(() => {
      if (
        document.visibilityState === "visible" &&
        (!isCurrentSocket() || !socket?.connected)
      ) {
        refreshIfCurrent();
      }
    }, FALLBACK_INTERVAL);

    return () => {
      disposed = true;
      socket?.off("message:new", handleMessage);
      socket?.off("message:read", handleRead);
      socket?.off("connect", handleReconnect);
      window.removeEventListener("focus", refreshIfCurrent);
      window.removeEventListener("online", refreshIfCurrent);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.clearInterval(timer);
      // The notification feature shares this socket.
    };
  }, [currentUserId, refresh]);

  const owned = useMemo(
    () =>
      conversations.filter((item) =>
        item.participants.some(
          (participant) => participant.userId === currentUserId,
        ),
      ),
    [conversations, currentUserId],
  );

  const unreadConversations = owned.filter((item) => unread(item) > 0).length;
  const unreadMessages = owned.reduce((sum, item) => sum + unread(item), 0);

  const query = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      owned
        .filter((item) => {
          if (filter === "UNREAD" && unread(item) === 0) return false;
          if (!query) return true;

          return (
            item.participants.some((participant) => {
              if (participant.userId === currentUserId) return false;
              const user = participant.user;
              return [user?.name, user?.role, user?.profile?.headline].some(
                (value) => value?.toLowerCase().includes(query),
              );
            }) || (item.lastMessage?.body ?? "").toLowerCase().includes(query)
          );
        })
        .sort(
          (a, b) =>
            activityTime(b) - activityTime(a) || b.id.localeCompare(a.id),
        ),
    [owned, filter, query, currentUserId],
  );

  const hasFilters = Boolean(query) || filter !== "ALL";
  const initialLoading = !settled || (loading && owned.length === 0);

  function resetFilters() {
    setSearch("");
    setFilter("ALL");
  }

  return (
    <section
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      aria-label="Conversation inbox"
    >
      <header className="border-b border-slate-100 px-4 pt-5 sm:px-6 sm:pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">
              Inbox
            </h2>
            <p className="mt-1 text-sm text-slate-500" aria-live="polite">
              {!settled
                ? "Loading your conversations..."
                : unreadMessages > 0
                  ? `${unreadMessages.toLocaleString("en-BD")} unread ${unreadMessages === 1 ? "message" : "messages"}`
                  : "Manage your conversations with clients and professionals."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            aria-label="Refresh conversations"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={loading ? "animate-spin" : ""}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        <div className="relative mt-5">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search conversations"
            placeholder="Search by name or message..."
            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-11 pr-11 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div
          className="mt-4 flex items-center gap-5 sm:gap-7"
          role="group"
          aria-label="Filter conversations"
        >
          {(
            [
              { value: "ALL", label: "All conversations", count: owned.length },
              { value: "UNREAD", label: "Unread", count: unreadConversations },
            ] as const
          ).map((tab) => (
            <button
              key={tab.value}
              type="button"
              aria-pressed={filter === tab.value}
              onClick={() => setFilter(tab.value)}
              className={`inline-flex items-center gap-2 border-b-2 pb-3 pt-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${filter === tab.value ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-900"}`}
            >
              {tab.label}
              {settled && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${filter === tab.value ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      {settled && error && (
        <div
          role="alert"
          className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4 sm:mx-6"
        >
          <div className="flex min-w-0 items-start gap-3 text-sm text-red-800">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <p className="break-words">{error}</p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void refresh()}
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Try again
          </button>
        </div>
      )}

      {initialLoading ? (
        <ConversationSkeleton />
      ) : filtered.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {filtered.map((conversation) => (
            <ConversationItem
              key={conversation.id}
              conversation={conversation}
              currentUserId={currentUserId}
            />
          ))}
        </div>
      ) : !error ? (
        <div className="flex min-h-80 flex-col items-center justify-center px-5 py-12 text-center">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
            {owned.length === 0 ? (
              <MessagesSquare size={30} strokeWidth={1.6} />
            ) : filter === "UNREAD" && !query ? (
              <MailOpen size={30} strokeWidth={1.6} />
            ) : (
              <SearchX size={30} strokeWidth={1.6} />
            )}
          </div>
          <h3 className="mt-5 text-base font-bold text-slate-900">
            {owned.length === 0
              ? "No conversations yet"
              : filter === "UNREAD" && !query
                ? "You're all caught up"
                : "No matching conversations"}
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
            {owned.length === 0
              ? "Conversations will appear here when a hire request is accepted."
              : filter === "UNREAD" && !query
                ? "You have no unread conversations."
                : "Try searching for another name or message."}
          </p>
          {owned.length > 0 && hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            >
              Show all conversations
            </button>
          )}
        </div>
      ) : null}

      {settled && owned.length > 0 && (
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:px-6">
          <p className="text-xs text-slate-500">
            {hasFilters
              ? `Showing ${filtered.length} of ${owned.length} conversations`
              : `${owned.length} ${owned.length === 1 ? "conversation" : "conversations"}`}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-indigo-700 hover:underline"
            >
              Clear filters
            </button>
          )}
        </footer>
      )}
    </section>
  );
}

export default function ConversationList({
  currentUserId,
}: ConversationListProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <ConversationSkeleton />
      </section>
    );
  }

  if (!isAuthenticated || !currentUserId || userId !== currentUserId) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-600">
        Please log in to access your messages.
      </section>
    );
  }

  return <Inbox key={currentUserId} currentUserId={currentUserId} />;
}
