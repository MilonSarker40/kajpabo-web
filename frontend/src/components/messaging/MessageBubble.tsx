"use client";

import { useState } from "react";
import { Check, CheckCheck, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";

import type { Message } from "@/modules/messaging/messaging.types";

// ==========================================
// CONFIGURATION
// ==========================================

const TIME_ZONE = "Asia/Dhaka";

const timeFormatter = new Intl.DateTimeFormat("en-BD", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

const dateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

// ==========================================
// TYPES
// ==========================================

interface MessageBubbleProps {
  message: Message;
  currentUserId: string;
}

// ==========================================
// DATE FORMATTER
// ==========================================

function formatDate(value: string, formatter: Intl.DateTimeFormat): string {
  const date = new Date(value);

  return Number.isFinite(date.getTime()) ? formatter.format(date) : "";
}

// ==========================================
// MESSAGE BUBBLE
// ==========================================

export default function MessageBubble({
  message,
  currentUserId,
}: MessageBubbleProps) {
  const [copying, setCopying] = useState(false);
  const isMine = message.senderId === currentUserId;
  const isRead = Boolean(message.readAt);
  const senderName = message.sender?.name?.trim() || "User";
  const messageTime = formatDate(message.createdAt, timeFormatter);
  const fullMessageDate = formatDate(message.createdAt, dateFormatter);
  const readTime = message.readAt
    ? formatDate(message.readAt, dateFormatter)
    : "";

  // ========================================
  // COPY MESSAGE
  // ========================================

  async function handleCopy(): Promise<void> {
    if (copying) return;

    if (typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error("Clipboard access is unavailable.");
      return;
    }

    setCopying(true);

    try {
      await navigator.clipboard.writeText(message.body);

      toast.success("Message copied");
    } catch {
      toast.error("Unable to copy message.");
    } finally {
      setCopying(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <article
      aria-label={isMine ? "Your message" : `Message from ${senderName}`}
      className={`flex w-full ${isMine ? "justify-end" : "justify-start"}`}
    >
      <div
        className={`group flex min-w-0 max-w-[96%]
          items-end gap-2
          sm:max-w-[80%]
          lg:max-w-[72%]
          ${isMine ? "flex-row-reverse" : "flex-row"}
        `}
      >
        {/* MESSAGE BUBBLE */}

        <div
          className={`min-w-0 rounded-2xl px-4 py-3
            ${
              isMine
                ? "rounded-br-md bg-indigo-600 text-white shadow-sm"
                : "rounded-bl-md border border-slate-200 bg-white text-slate-800 shadow-sm"
            }
          `}
        >
          {/* SENDER NAME */}

          {!isMine && (
            <p className="mb-1.5 text-xs font-semibold text-indigo-600">
              {senderName}
            </p>
          )}

          {/* MESSAGE BODY */}

          <p
            dir="auto"
            className="whitespace-pre-wrap break-words text-sm leading-6 [overflow-wrap:anywhere]"
          >
            {message.body}
          </p>

          {/* MESSAGE FOOTER */}

          <div
            className={`mt-2 flex select-none items-center
              justify-end gap-1.5
              ${isMine ? "text-indigo-100" : "text-slate-500"}
            `}
          >
            {/* TIMESTAMP */}

            {messageTime && (
              <time
                dateTime={message.createdAt}
                title={fullMessageDate}
                className="whitespace-nowrap text-[11px] font-medium tabular-nums"
              >
                {messageTime}
              </time>
            )}

            {/* SENT / READ STATUS */}

            {isMine && (
              <span
                title={
                  isRead ? (readTime ? `Read at ${readTime}` : "Read") : "Sent"
                }
                className="inline-flex shrink-0 items-center"
              >
                <span className="sr-only">
                  {isRead ? "Message read" : "Message sent"}
                </span>

                {isRead ? (
                  <CheckCheck
                    size={17}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="text-cyan-200"
                  />
                ) : (
                  <Check
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="text-indigo-100"
                  />
                )}
              </span>
            )}
          </div>
        </div>

        {/* COPY MESSAGE BUTTON */}

        <button
          type="button"
          onClick={() => void handleCopy()}
          disabled={copying}
          aria-label="Copy message"
          title="Copy message"
          className="
            mb-0.5 inline-flex size-8 shrink-0
            items-center justify-center
            rounded-lg border border-slate-200
            bg-white text-slate-500 shadow-sm
            transition-colors
            hover:border-indigo-200
            hover:bg-indigo-50
            hover:text-indigo-600
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-indigo-500
            disabled:cursor-not-allowed
            disabled:opacity-50
            [@media(hover:hover)]:opacity-0
            [@media(hover:hover)]:group-hover:opacity-100
            focus-visible:opacity-100
          "
        >
          {copying ? (
            <Loader2 size={14} aria-hidden="true" className="animate-spin" />
          ) : (
            <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
      </div>
    </article>
  );
}
