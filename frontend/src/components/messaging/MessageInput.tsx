"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import axios from "axios";
import { AlertCircle, Loader2, Send } from "lucide-react";

import { getSocket, getSocketUserId } from "@/lib/socket";
import { useAuthStore } from "@/modules/auth/auth.store";
import { useMessagingStore } from "@/modules/messaging/messaging.store";

const MAX_LENGTH = 5000;
const MAX_HEIGHT = 144;
const TYPING_INTERVAL = 1800;
const TYPING_IDLE_DELAY = 2200;

interface MessageInputProps {
  conversationId: string;
}

interface ComposerProps extends MessageInputProps {
  userId: string;
}

type TypingSession = {
  socket: NonNullable<ReturnType<typeof getSocket>>;
  connectionId: string | undefined;
  lastSentAt: number;
};

function canAccessChat(userId: string, conversationId: string): boolean {
  const auth = useAuthStore.getState();
  const active = useMessagingStore.getState().activeConversation;

  return (
    auth.isAuthenticated &&
    auth.user?.id === userId &&
    active?.id === conversationId &&
    active.participants.some((participant) => participant.userId === userId)
  );
}

function getSendError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;

    if (!error.response) {
      return "Unable to confirm delivery. Check the conversation before retrying.";
    }
  }

  return "Unable to send your message. Please try again.";
}

export default function MessageInput({ conversationId }: MessageInputProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const active = useMessagingStore((state) => state.activeConversation);

  if (
    !authenticated ||
    !userId ||
    active?.id !== conversationId ||
    !active.participants.some((participant) => participant.userId === userId)
  ) {
    return (
      <div
        role="status"
        className="border-t border-slate-200 bg-white p-4 text-center text-sm text-slate-500"
      >
        You cannot send messages in this conversation.
      </div>
    );
  }

  return (
    <MessageComposer
      key={`${userId}:${conversationId}`}
      userId={userId}
      conversationId={conversationId}
    />
  );
}

function MessageComposer({ userId, conversationId }: ComposerProps) {
  const sending = useMessagingStore((state) => state.sending);
  const sendMessage = useMessagingStore((state) => state.sendMessage);

  const [content, setContent] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mountedRef = useRef(false);
  const submittingRef = useRef(false);
  const composingRef = useRef(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingRef = useRef<TypingSession | null>(null);

  const busy = sending || submitting;
  const remaining = MAX_LENGTH - content.length;
  const canSend = !busy && Boolean(content.trim()) && remaining >= 0;

  const stopTyping = useCallback(() => {
    if (typingTimerRef.current !== null) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    const previous = typingRef.current;
    typingRef.current = null;

    if (
      previous?.socket.connected &&
      previous.socket.id === previous.connectionId &&
      getSocket() === previous.socket &&
      getSocketUserId() === userId &&
      canAccessChat(userId, conversationId)
    ) {
      // Typing is ephemeral; do not queue stale typing events while offline.
      previous.socket.volatile.emit("typing:stop", conversationId);
    }
  }, [userId, conversationId]);

  function startTyping() {
    if (
      submittingRef.current ||
      useMessagingStore.getState().sending ||
      !canAccessChat(userId, conversationId)
    ) {
      stopTyping();
      return;
    }

    const socket = getSocket();

    if (!socket?.connected || getSocketUserId() !== userId) {
      stopTyping();
      return;
    }

    const previous = typingRef.current;
    const now = Date.now();

    if (
      !previous ||
      previous.socket !== socket ||
      previous.connectionId !== socket.id ||
      now - previous.lastSentAt >= TYPING_INTERVAL
    ) {
      socket.volatile.emit("typing:start", conversationId);
      typingRef.current = { socket, connectionId: socket.id, lastSentAt: now };
    }

    if (typingTimerRef.current !== null) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(stopTyping, TYPING_IDLE_DELAY);
  }

  function handleContentChange(value: string) {
    const next = value.slice(0, MAX_LENGTH);
    setContent(next);
    setSendError(null);

    if (next.trim()) startTyping();
    else stopTyping();
  }

  // Measure after the DOM updates so growing/shrinking the textarea
  // does not cause an extra visible frame with the wrong height.
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const height = textarea.scrollHeight;
    textarea.style.height = `${Math.min(height, MAX_HEIGHT)}px`;
    textarea.style.overflowY = height > MAX_HEIGHT ? "auto" : "hidden";
  }, []);

  useLayoutEffect(() => {
    resizeTextarea();
  }, [content, resizeTextarea]);

  useEffect(() => {
    mountedRef.current = true;
    function onVisibilityChange() {
      if (document.visibilityState !== "visible") stopTyping();
    }

    window.addEventListener("resize", resizeTextarea);
    window.addEventListener("blur", stopTyping);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("resize", resizeTextarea);
      window.removeEventListener("blur", stopTyping);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopTyping();
    };
  }, [resizeTextarea, stopTyping]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = content.trim();

    // The ref closes the gap before React commits the disabled button.
    if (
      !body ||
      content.length > MAX_LENGTH ||
      submittingRef.current ||
      composingRef.current ||
      useMessagingStore.getState().sending ||
      !canAccessChat(userId, conversationId)
    )
      return;

    submittingRef.current = true;
    setSubmitting(true);
    setSendError(null);
    stopTyping();

    try {
      await sendMessage(conversationId, { body });

      if (mountedRef.current && canAccessChat(userId, conversationId)) {
        setContent("");
      }
    } catch (error) {
      // Keep the unsent draft. Only the current account/chat sees this error.
      if (mountedRef.current && canAccessChat(userId, conversationId)) {
        setSendError(getSendError(error));
      }
    } finally {
      submittingRef.current = false;
      if (mountedRef.current) setSubmitting(false);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Keep Bengali and other IME composition safe (including WebKit).
    if (
      composingRef.current ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    )
      return;

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend && !submittingRef.current) {
        event.currentTarget.form?.requestSubmit();
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-slate-200 bg-white px-3 py-3 sm:px-5 sm:py-4"
    >
      {sendError && (
        <div
          role="alert"
          className="mb-3 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-5 text-red-700"
        >
          <AlertCircle
            size={16}
            aria-hidden="true"
            className="mt-0.5 shrink-0"
          />
          <p>{sendError}</p>
        </div>
      )}

      <div className="flex items-end gap-2 sm:gap-3">
        <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50/80 transition focus-within:border-indigo-400 focus-within:bg-white focus-within:ring-4 focus-within:ring-indigo-500/10">
          <textarea
            ref={textareaRef}
            rows={1}
            maxLength={MAX_LENGTH}
            value={content}
            readOnly={busy}
            onChange={(event) => handleContentChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onCompositionStart={() => {
              composingRef.current = true;
            }}
            onCompositionEnd={() => {
              composingRef.current = false;
            }}
            onBlur={stopTyping}
            placeholder="Write a message..."
            aria-label="Message"
            aria-describedby="message-keyboard-hint"
            dir="auto"
            enterKeyHint="send"
            className="block min-h-12 max-h-36 w-full resize-none rounded-2xl bg-transparent px-4 py-3 text-sm leading-6 text-slate-800 outline-none placeholder:text-slate-400 read-only:opacity-70"
          />
        </div>

        <button
          type="submit"
          disabled={!canSend}
          aria-label={busy ? "Sending message" : "Send message"}
          aria-busy={busy}
          title={busy ? "Sending message" : "Send message"}
          className="inline-flex h-12 min-w-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 disabled:shadow-none sm:px-5"
        >
          {busy ? (
            <Loader2 size={19} aria-hidden="true" className="animate-spin" />
          ) : (
            <Send size={18} aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {busy ? "Sending..." : "Send"}
          </span>
        </button>
      </div>

      <div className="mt-2 flex min-h-4 items-center justify-between gap-2 px-1">
        <p
          id="message-keyboard-hint"
          className="sr-only text-[11px] text-slate-500 sm:not-sr-only"
        >
          <kbd className="font-semibold">Enter</kbd> to send{" "}
          <span aria-hidden="true">·</span>{" "}
          <kbd className="font-semibold">Shift + Enter</kbd> for a new line
        </p>
        <div
          role="status"
          className="ml-auto text-right text-[11px] tabular-nums"
        >
          {remaining <= 250 && (
            <span
              className={
                remaining === 0
                  ? "font-semibold text-red-600"
                  : "text-amber-700"
              }
            >
              {remaining === 0
                ? "Character limit reached"
                : `${remaining} characters left`}
            </span>
          )}
        </div>
      </div>
    </form>
  );
}
