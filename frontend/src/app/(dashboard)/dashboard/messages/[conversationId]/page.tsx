"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  MessageSquare,
  RefreshCw,
} from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useMessagingStore } from "@/modules/messaging/messaging.store";
import { useMessagingSocket } from "@/modules/messaging/useMessagingSocket";
import type { Conversation } from "@/modules/messaging/messaging.types";
import ChatWindow from "@/components/messaging/ChatWindow";

// ==========================================
// CONFIGURATION
// ==========================================
const MESSAGES_ROUTE = "/dashboard/messages";

// ==========================================
// TYPES
// ==========================================

interface ConversationContentProps {
  conversationId: string;
  userId: string;
}

interface AuthorizedChatProps {
  conversation: Conversation;
  currentUserId: string;
}

interface LoadResult {
  attempt: number;
  error: string | null;
}

// ==========================================
// LOADING COMPONENT
// ==========================================

function ConversationLoading() {
  return (
    <div
      role="status"
      className="flex min-h-80 flex-col items-center justify-center gap-3"
    >
      <Loader2 size={28} className="animate-spin text-indigo-600" />

      <p className="text-sm text-slate-500">Loading conversation...</p>
    </div>
  );
}

// ==========================================
// ERROR / UNAVAILABLE COMPONENT
// ==========================================

function ConversationUnavailable({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center sm:p-12">
      <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        {onRetry ? <AlertCircle size={30} /> : <MessageSquare size={30} />}
      </div>

      <h2 className="mt-5 text-lg font-bold text-slate-900">
        Conversation unavailable
      </h2>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
        {message}
      </p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href={MESSAGES_ROUTE}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <ArrowLeft size={16} />
          Back to Messages
        </Link>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        )}
      </div>
    </section>
  );
}

// ==========================================
// AUTHORIZED CHAT
// ==========================================

function AuthorizedChat({ conversation, currentUserId }: AuthorizedChatProps) {
  const typingUserId = useMessagingStore((state) => state.typingUserId);

  useMessagingSocket({
    conversationId: conversation.id,
    currentUserId,
  });

  return (
    <ChatWindow
      conversation={conversation}
      currentUserId={currentUserId}
      typingUserId={typingUserId}
    />
  );
}

// ==========================================
// CONVERSATION CONTENT
// ==========================================

function ConversationContent({
  conversationId,
  userId,
}: ConversationContentProps) {
  const conversations = useMessagingStore((state) => state.conversations);

  const activeConversationId = useMessagingStore(
    (state) => state.activeConversation?.id,
  );

  const fetchConversations = useMessagingStore(
    (state) => state.fetchConversations,
  );

  const setActiveConversation = useMessagingStore(
    (state) => state.setActiveConversation,
  );

  const [attempt, setAttempt] = useState(0);

  const [result, setResult] = useState<LoadResult | null>(null);

  // ========================================
  // FETCH USER CONVERSATIONS
  // ========================================

  useEffect(() => {
    let disposed = false;

    function isCurrentSession() {
      const auth = useAuthStore.getState();

      return !disposed && auth.isAuthenticated && auth.user?.id === userId;
    }

    async function loadConversation() {
      try {
        await fetchConversations();

        if (isCurrentSession()) {
          setResult({
            attempt,
            error: null,
          });
        }
      } catch {
        if (isCurrentSession()) {
          setResult({
            attempt,
            error: "Unable to load your conversation. Please try again.",
          });
        }
      }
    }

    void loadConversation();

    return () => {
      disposed = true;
    };
  }, [attempt, userId, fetchConversations]);

  // ========================================
  // VERIFY CONVERSATION MEMBERSHIP
  // ========================================

  const currentResult = result?.attempt === attempt ? result : null;

  const conversation =
    currentResult && !currentResult.error
      ? (conversations.find(
          (item) =>
            item.id === conversationId &&
            item.participants.some(
              (participant) => participant.userId === userId,
            ),
        ) ?? null)
      : null;

  const authorizedId = conversation?.id;

  // ========================================
  // ACTIVATE AUTHORIZED CONVERSATION
  // ========================================

  useEffect(() => {
    if (!conversation) return;

    const auth = useAuthStore.getState();

    if (auth.isAuthenticated && auth.user?.id === userId) {
      setActiveConversation(conversation);
    }
  }, [conversation, userId, setActiveConversation]);

  // ========================================
  // CLEAR ACTIVE CONVERSATION
  // ========================================

  useEffect(() => {
    if (!authorizedId) return;

    return () => {
      const auth = useAuthStore.getState();

      const store = useMessagingStore.getState();

      if (
        auth.user?.id === userId &&
        store.activeConversation?.id === authorizedId
      ) {
        store.setActiveConversation(null);
      }
    };
  }, [authorizedId, userId]);

  // ========================================
  // LOADING STATE
  // ========================================

  if (!currentResult) {
    return <ConversationLoading />;
  }

  // ========================================
  // ERROR STATE
  // ========================================

  if (currentResult.error) {
    return (
      <ConversationUnavailable
        message={currentResult.error}
        onRetry={() => setAttempt((previous) => previous + 1)}
      />
    );
  }

  // ========================================
  // UNAUTHORIZED CONVERSATION
  // ========================================

  if (!conversation) {
    return (
      <ConversationUnavailable message="This conversation does not exist or you do not have permission to access it." />
    );
  }

  // ========================================
  // WAIT FOR ACTIVE CHAT
  // ========================================

  if (activeConversationId !== conversation.id) {
    return <ConversationLoading />;
  }

  // ========================================
  // CHAT WINDOW
  // ========================================

  return <AuthorizedChat conversation={conversation} currentUserId={userId} />;
}

// ==========================================
// CONVERSATION PAGE
// ==========================================

export default function ConversationPage() {
  const { conversationId } = useParams<{
    conversationId: string;
  }>();

  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return <ConversationLoading />;
  }

  if (!isAuthenticated || !user?.id) {
    return (
      <ConversationUnavailable message="Please log in to access this conversation." />
    );
  }

  if (
    typeof conversationId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(conversationId)
  ) {
    return <ConversationUnavailable message="Invalid conversation." />;
  }

  return (
    <section className="mx-auto w-full">
      <ConversationContent
        key={`${user.id}:${conversationId}`}
        conversationId={conversationId}
        userId={user.id}
      />
    </section>
  );
}
