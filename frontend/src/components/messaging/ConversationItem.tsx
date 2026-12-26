"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, CheckCheck, ChevronRight } from "lucide-react";

import apiClient from "@/lib/axios";
import type { Conversation } from "@/modules/messaging/messaging.types";

interface ConversationItemProps {
  conversation: Conversation;
  currentUserId: string;
}

const TIME_ZONE = "Asia/Dhaka";

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

const yearFormatter = new Intl.DateTimeFormat("en-BD", {
  year: "numeric",
  timeZone: TIME_ZONE,
});

const timeFormatter = new Intl.DateTimeFormat("en-BD", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

const shortDateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});

const fullDateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});

function formatConversationTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";

  const now = new Date();
  const yesterday = new Date(now.getTime() - 86_400_000);
  const day = dayFormatter.format(date);

  if (day === dayFormatter.format(now)) return timeFormatter.format(date);
  if (day === dayFormatter.format(yesterday)) return "Yesterday";

  return yearFormatter.format(date) === yearFormatter.format(now)
    ? shortDateFormatter.format(date)
    : fullDateFormatter.format(date);
}

function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function resolveAvatarUrl(value?: string | null): string | null {
  const url = value?.trim();
  if (!url) return null;

  try {
    if (/^https?:\/\//i.test(url)) {
      const parsed = new URL(url);
      if (parsed.username || parsed.password) return null;
      return parsed.href;
    }

    // Relative paths are served by the API's origin, not /api/v1.
    // Avoid protocol-relative URLs and unexpected URL schemes.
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

    if (/^https?:\/\//i.test(base)) {
      return new URL(path, new URL(base).origin).href;
    }

    // Same-origin deployments can serve uploads through a reverse proxy.
    return path;
  } catch {
    return null;
  }
}

function getRoleInfo(role?: string) {
  switch (role) {
    case "CLIENT":
      return { label: "Client", avatar: "bg-emerald-100 text-emerald-700" };
    case "EMPLOYEE":
      return { label: "Professional", avatar: "bg-indigo-100 text-indigo-700" };
    case "ADMIN":
      return { label: "Admin", avatar: "bg-amber-100 text-amber-700" };
    default:
      return { label: "User", avatar: "bg-slate-100 text-slate-600" };
  }
}

interface AvatarProps {
  src: string | null;
  name: string;
  color: string;
}

function ParticipantAvatar({ src, name, color }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className={`relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-bold ring-1 ring-slate-900/5 sm:size-14 sm:text-base ${color}`}
    >
      {getInitials(name)}
      {src && !failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          width={56}
          height={56}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 size-full object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export default function ConversationItem({
  conversation,
  currentUserId,
}: ConversationItemProps) {
  const pathname = usePathname();
  const href = `/dashboard/messages/${encodeURIComponent(conversation.id)}`;
  const isActive = pathname === href;

  const otherUser = conversation.participants.find(
    (participant) => participant.userId !== currentUserId,
  )?.user;

  const name = otherUser?.name?.trim() || "Unknown user";
  const role = getRoleInfo(otherUser?.role);
  const headline = otherUser?.profile?.headline?.trim();
  const avatar = resolveAvatarUrl(otherUser?.avatarUrl);

  const lastMessage = conversation.lastMessage;
  const isMine = lastMessage?.senderId === currentUserId;
  const isRead = Boolean(lastMessage?.readAt);
  const preview =
    lastMessage?.body?.replace(/\s+/g, " ").trim() || "Start a conversation";

  const count = conversation.unreadCount ?? 0;
  const unreadCount = Number.isFinite(count)
    ? Math.max(0, Math.floor(count))
    : 0;
  const hasUnread = unreadCount > 0;

  const timestamp = lastMessage?.createdAt || conversation.updatedAt;
  const displayTime = formatConversationTime(timestamp);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`group relative flex min-w-0 items-center gap-3 border-l-[3px] px-3.5 py-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 sm:gap-4 sm:px-[21px] sm:py-5 ${
        isActive
          ? "border-indigo-600 bg-indigo-50"
          : hasUnread
            ? "border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/80"
            : "border-transparent bg-white hover:bg-slate-50"
      }`}
    >
      {/* Key by URL so a failed image can recover after an avatar update. */}
      <ParticipantAvatar
        key={avatar ?? "initials"}
        src={avatar}
        name={name}
        color={role.avatar}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-3">
          <h3
            className={`truncate text-sm sm:text-base ${hasUnread || isActive ? "font-bold text-slate-950" : "font-semibold text-slate-800"}`}
          >
            {name}
          </h3>

          {displayTime && (
            <time
              dateTime={timestamp}
              className={`shrink-0 whitespace-nowrap text-[11px] tabular-nums sm:text-xs ${hasUnread ? "font-semibold text-indigo-700" : "text-slate-500"}`}
            >
              {displayTime}
            </time>
          )}
        </div>

        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
          <span className="shrink-0">{role.label}</span>
          {headline && (
            <>
              <span aria-hidden="true" className="shrink-0 text-slate-300">
                ·
              </span>
              <span className="truncate">{headline}</span>
            </>
          )}
        </div>

        <div className="mt-2 flex min-w-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            {lastMessage && isMine && (
              <span className="shrink-0" title={isRead ? "Read" : "Sent"}>
                <span className="sr-only">{isRead ? "Read." : "Sent."}</span>
                {isRead ? (
                  <CheckCheck
                    size={17}
                    aria-hidden="true"
                    className="text-indigo-600"
                  />
                ) : (
                  <Check
                    size={16}
                    aria-hidden="true"
                    className="text-slate-400"
                  />
                )}
              </span>
            )}

            <p
              dir="auto"
              className={`truncate text-sm leading-6 ${hasUnread ? "font-semibold text-slate-800" : "text-slate-500"} ${!lastMessage ? "italic" : ""}`}
            >
              {lastMessage && isMine && (
                <span className="font-medium">You: </span>
              )}
              {preview}
            </p>
          </div>

          {hasUnread ? (
            <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 px-1.5 text-[11px] font-bold tabular-nums text-white">
              <span aria-hidden="true">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
              <span className="sr-only">
                {unreadCount} unread{" "}
                {unreadCount === 1 ? "message" : "messages"}
              </span>
            </span>
          ) : (
            <ChevronRight
              size={17}
              aria-hidden="true"
              className={`hidden shrink-0 transition-colors sm:block ${isActive ? "text-indigo-600" : "text-slate-300 group-hover:text-indigo-600"}`}
            />
          )}
        </div>
      </div>
    </Link>
  );
}
