"use client";

import { useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  BriefcaseBusiness,
  FolderKanban,
  Store,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  FileText,
  Handshake,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Star,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";
import type { UserRole } from "@/modules/auth/auth.types";
import type { Notification } from "@/modules/notifications/notification.types";

interface NotificationItemProps {
  notification: Notification;
  onRead: (id: string) => void | Promise<void>;
}

interface Appearance {
  icon: LucideIcon;
  category: string;
  color: string;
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
const shortDateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  timeZone: TIME_ZONE,
});
const longDateFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: TIME_ZONE,
});
const timestampFormatter = new Intl.DateTimeFormat("en-BD", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: TIME_ZONE,
});

function formatTime(value: string): { label: string; full: string } {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()))
    return { label: "Unknown date", full: "" };

  const now = new Date();
  const elapsed = Math.max(0, now.getTime() - date.getTime());
  const minutes = Math.floor(elapsed / 60_000);
  const hours = Math.floor(elapsed / 3_600_000);
  const full = timestampFormatter.format(date);

  if (minutes < 1) return { label: "Just now", full };
  if (minutes < 60) return { label: `${minutes} min ago`, full };
  if (hours < 24) return { label: `${hours} hr ago`, full };

  const yesterday = new Date(now.getTime() - 86_400_000);
  if (dayFormatter.format(date) === dayFormatter.format(yesterday)) {
    return { label: "Yesterday", full };
  }

  return {
    label:
      yearFormatter.format(date) === yearFormatter.format(now)
        ? shortDateFormatter.format(date)
        : longDateFormatter.format(date),
    full,
  };
}

const colors = {
  indigo: "bg-indigo-50 text-indigo-600",
  blue: "bg-blue-50 text-blue-600",
  violet: "bg-violet-50 text-violet-600",
  green: "bg-emerald-50 text-emerald-700",
  red: "bg-red-50 text-red-600",
  amber: "bg-amber-50 text-amber-700",
  slate: "bg-slate-100 text-slate-600",
};

function appearance(
  icon: LucideIcon,
  category: string,
  color: keyof typeof colors,
): Appearance {
  return { icon, category, color: colors[color] };
}

// Older and newer backend event names map to the same presentation and route.
function normalizeType(type: string): string {
  switch (type) {
    case "HIRE_REQUEST":
      return "NEW_HIRE_REQUEST";
    case "HIRE_ACCEPTED":
      return "HIRE_REQUEST_ACCEPTED";
    case "HIRE_REJECTED":
      return "HIRE_REQUEST_REJECTED";
    default:
      return type;
  }
}

// Resolve the specific activity before the broader Prisma notification type.
const knownEvents = new Set([
  "NEW_MESSAGE",
  "NEW_APPLICATION",
  "APPLICATION_UPDATE",
  "APPLICATION_STATUS_UPDATED",
  "APPLICATION_ACCEPTED",
  "APPLICATION_REJECTED",
  "APPLICATION_WITHDRAWN",
  "JOB_UPDATE",
  "JOB_SUBMITTED",
  "JOB_REVIEWED",
  "PROJECT_UPDATE",
  "PROJECT_SUBMITTED",
  "PROJECT_REVIEWED",
  "SERVICE_UPDATE",
  "SERVICE_SUBMITTED",
  "SERVICE_REVIEWED",
  "NEW_HIRE_REQUEST",
  "HIRE_REQUEST_ACCEPTED",
  "HIRE_REQUEST_REJECTED",
  "HIRE_CANCELLED",
  "NEW_PROPOSAL",
  "PROPOSAL_ACCEPTED",
  "PROPOSAL_REJECTED",
  "NEW_EMPLOYEE_REVIEW",
  "EMPLOYEE_REVIEW_UPDATED",
  "SYSTEM",
]);

function getEvent(notification: Notification): string {
  const raw = notification.data?.event;
  if (typeof raw === "string") {
    const event = normalizeType(raw);
    if (knownEvents.has(event)) return event;
  }
  return normalizeType(notification.type);
}

function moderationAppearance(
  icon: LucideIcon,
  category: string,
  status?: string,
): Appearance {
  switch (status) {
    case "APPROVED":
    case "PUBLISHED":
    case "OPEN":
      return appearance(CheckCircle2, category, "green");
    case "REJECTED":
      return appearance(XCircle, category, "red");
    case "PENDING":
      return appearance(icon, category, "amber");
    default:
      return appearance(icon, category, "blue");
  }
}

function applicationAppearance(status?: string): Appearance {
  switch (status) {
    case "REVIEWING":
      return appearance(Eye, "Application", "blue");
    case "SHORTLISTED":
      return appearance(Star, "Application", "amber");
    case "INTERVIEW":
      return appearance(CalendarDays, "Interview", "violet");
    case "ACCEPTED":
      return appearance(CheckCircle2, "Application", "green");
    case "REJECTED":
      return appearance(XCircle, "Application", "red");
    case "WITHDRAWN":
      return appearance(RotateCcw, "Application", "slate");
    default:
      return appearance(FileText, "Application", "blue");
  }
}

function getAppearance(type: string, status?: string): Appearance {
  switch (normalizeType(type)) {
    case "NEW_MESSAGE":
      return appearance(MessageCircle, "Message", "indigo");
    case "NEW_APPLICATION":
      return applicationAppearance();
    case "APPLICATION_UPDATE":
    case "APPLICATION_STATUS_UPDATED":
      return applicationAppearance(status);
    case "APPLICATION_WITHDRAWN":
      return applicationAppearance("WITHDRAWN");
    case "APPLICATION_ACCEPTED":
      return applicationAppearance("ACCEPTED");
    case "APPLICATION_REJECTED":
      return applicationAppearance("REJECTED");
    case "JOB_SUBMITTED":
      return moderationAppearance(BriefcaseBusiness, "Job", "PENDING");
    case "JOB_UPDATE":
    case "JOB_REVIEWED":
      return moderationAppearance(BriefcaseBusiness, "Job", status);
    case "PROJECT_SUBMITTED":
      return moderationAppearance(FolderKanban, "Project", "PENDING");
    case "PROJECT_UPDATE":
    case "PROJECT_REVIEWED":
      return moderationAppearance(FolderKanban, "Project", status);
    case "SERVICE_SUBMITTED":
      return moderationAppearance(Store, "Skill service", "PENDING");
    case "SERVICE_UPDATE":
    case "SERVICE_REVIEWED":
      return moderationAppearance(Store, "Skill service", status);
    case "HIRE_CANCELLED":
      return appearance(RotateCcw, "Hire request", "slate");
    case "NEW_HIRE_REQUEST":
      return appearance(Handshake, "Hire request", "violet");
    case "HIRE_REQUEST_ACCEPTED":
      return appearance(CheckCircle2, "Hire request", "green");
    case "HIRE_REQUEST_REJECTED":
      return appearance(XCircle, "Hire request", "red");
    case "NEW_PROPOSAL":
      return appearance(Send, "Proposal", "indigo");
    case "PROPOSAL_ACCEPTED":
      return appearance(CheckCircle2, "Proposal", "green");
    case "PROPOSAL_REJECTED":
      return appearance(XCircle, "Proposal", "red");
    case "NEW_EMPLOYEE_REVIEW":
    case "EMPLOYEE_REVIEW_UPDATED":
      return appearance(Star, "Rating & review", "amber");
    case "SYSTEM":
      return appearance(Bell, "System", "slate");
    default:
      return appearance(Bell, "Notification", "slate");
  }
}

function safeId(value: unknown): string | null {
  return typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value)
    ? encodeURIComponent(value)
    : null;
}

// Never navigate to arbitrary URLs provided by notification payloads.
function getHref(notification: Notification, role: UserRole): string | null {
  const data = notification.data;

  switch (getEvent(notification)) {
    case "NEW_MESSAGE": {
      const id = safeId(data?.conversationId);
      return id ? `/dashboard/messages/${id}` : "/dashboard/messages";
    }

    case "NEW_APPLICATION":
    case "APPLICATION_WITHDRAWN":
      return role === "CLIENT" ? "/dashboard/client/applications" : null;

    case "APPLICATION_UPDATE":
      if (role === "CLIENT") return "/dashboard/client/applications";
      if (role === "EMPLOYEE") return "/dashboard/employee/applications";
      return null;

    case "APPLICATION_STATUS_UPDATED":
    case "APPLICATION_ACCEPTED":
    case "APPLICATION_REJECTED":
      return role === "EMPLOYEE" ? "/dashboard/employee/applications" : null;

    case "JOB_SUBMITTED":
      return role === "ADMIN" ? "/dashboard/admin/jobs" : null;
    case "JOB_REVIEWED":
      return role === "CLIENT" ? "/dashboard/client/jobs" : null;
    case "JOB_UPDATE":
      if (role === "ADMIN") return "/dashboard/admin/jobs";
      if (role === "CLIENT") return "/dashboard/client/jobs";
      return null;

    case "PROJECT_SUBMITTED":
      return role === "ADMIN" ? "/dashboard/admin/projects" : null;
    case "PROJECT_REVIEWED":
      return role === "CLIENT" ? "/dashboard/client/projects" : null;
    case "PROJECT_UPDATE":
      if (role === "ADMIN") return "/dashboard/admin/projects";
      if (role === "CLIENT") return "/dashboard/client/projects";
      return null;

    case "SERVICE_SUBMITTED":
      return role === "ADMIN" ? "/dashboard/admin/skill-services" : null;
    case "SERVICE_REVIEWED":
      return role === "EMPLOYEE" ? "/dashboard/employee/my-skills" : null;
    case "SERVICE_UPDATE":
      if (role === "ADMIN") return "/dashboard/admin/skill-services";
      if (role === "EMPLOYEE") return "/dashboard/employee/my-skills";
      return null;

    case "NEW_HIRE_REQUEST":
    case "HIRE_REQUEST_ACCEPTED":
    case "HIRE_REQUEST_REJECTED":
    case "HIRE_CANCELLED":
      if (role === "CLIENT") return "/dashboard/client/hire-requests";
      if (role === "EMPLOYEE") return "/dashboard/employee/hire-requests";
      return null;

    case "NEW_PROPOSAL":
      return role === "CLIENT" ? "/dashboard/client/projects/proposals" : null;

    case "PROPOSAL_ACCEPTED":
    case "PROPOSAL_REJECTED":
      return role === "EMPLOYEE"
        ? "/dashboard/employee/projects/proposals"
        : null;

    case "NEW_EMPLOYEE_REVIEW":
    case "EMPLOYEE_REVIEW_UPDATED":
      return role === "EMPLOYEE" ? "/dashboard/employee/profile" : null;

    default:
      return null;
  }
}

function currentOwner(notification: Notification) {
  const auth = useAuthStore.getState();
  return auth.isInitialized &&
    auth.isAuthenticated &&
    auth.user?.id === notification.userId
    ? auth.user
    : null;
}

export default function NotificationItem(props: NotificationItemProps) {
  const user = useAuthStore((state) => state.user);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const initialized = useAuthStore((state) => state.isInitialized);

  if (
    !initialized ||
    !authenticated ||
    !user ||
    user.id !== props.notification.userId
  )
    return null;

  return (
    <ItemContent
      key={`${user.id}:${props.notification.id}`}
      {...props}
      role={user.role}
    />
  );
}

function ItemContent({
  notification,
  onRead,
  role,
}: NotificationItemProps & { role: UserRole }) {
  const router = useRouter();
  const [marking, setMarking] = useState(false);
  const markingRef = useRef(false);
  const mountedRef = useRef(false);

  const unread = !notification.readAt;
  const status =
    typeof notification.data?.status === "string"
      ? notification.data.status
      : undefined;
  const visual = getAppearance(getEvent(notification), status);
  const Icon = visual.icon;
  const time = formatTime(notification.createdAt);

  const href = getHref(notification, role);
  const actionable = Boolean(href) || unread;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  async function handleRead() {
    if (!unread || markingRef.current || !currentOwner(notification)) return;

    markingRef.current = true;
    setMarking(true);

    try {
      await onRead(notification.id);
    } catch {
      if (currentOwner(notification)) {
        toast.error("Unable to mark notification as read.");
      }
    } finally {
      markingRef.current = false;
      if (mountedRef.current) setMarking(false);
    }
  }

  function handleOpen() {
    const user = currentOwner(notification);
    if (!user) return;

    // Recalculate from the current authenticated role rather than stale props.
    const destination = getHref(notification, user.role);

    if (unread) void handleRead();
    // Navigation remains available even if marking read fails.
    if (destination) router.push(destination);
  }

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`flex size-11 shrink-0 items-center justify-center rounded-xl sm:size-12 ${visual.color}`}
      >
        <Icon size={22} strokeWidth={1.8} />
      </span>

      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          <span className="font-medium text-slate-600">{visual.category}</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          {time.full ? (
            <time
              dateTime={notification.createdAt}
              title={time.full}
              className="text-slate-500"
            >
              {time.label}
            </time>
          ) : (
            <span className="text-slate-500">{time.label}</span>
          )}
        </span>
        <span
          className={`mt-1 block text-sm leading-6 [overflow-wrap:anywhere] ${unread ? "font-bold text-slate-900" : "font-semibold text-slate-800"}`}
        >
          {notification.title}
        </span>
        <span
          dir="auto"
          className="mt-1 block whitespace-pre-wrap text-sm leading-6 text-slate-600 [overflow-wrap:anywhere]"
        >
          {notification.body}
        </span>
        {unread && <span className="sr-only">Unread notification</span>}
      </span>

      {href && (
        <ChevronRight
          size={17}
          aria-hidden="true"
          className="mt-3 hidden shrink-0 text-slate-400 transition-colors group-hover:text-indigo-600 sm:block"
        />
      )}
    </>
  );

  return (
    <article
      className={`group flex items-start gap-2.5 border-l-[3px] px-3.5 py-4 transition-colors sm:gap-4 sm:px-[21px] sm:py-5 ${unread ? "border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50/80" : "border-transparent bg-white hover:bg-slate-50"}`}
    >
      {actionable ? (
        <button
          type="button"
          onClick={handleOpen}
          disabled={!href && marking}
          className="flex min-w-0 flex-1 items-start gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-wait sm:gap-4"
        >
          {content}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
          {content}
        </div>
      )}

      {unread && (
        <div className="flex shrink-0 flex-col items-center gap-3 pt-1">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-indigo-600"
          />
          <button
            type="button"
            onClick={() => void handleRead()}
            disabled={marking}
            aria-label={`Mark ${notification.title} as read`}
            aria-busy={marking}
            title="Mark as read"
            className="inline-flex size-8 items-center justify-center rounded-lg border border-indigo-100 bg-white text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-wait disabled:opacity-60"
          >
            {marking ? (
              <Loader2 size={16} aria-hidden="true" className="animate-spin" />
            ) : (
              <Check size={17} aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </article>
  );
}
