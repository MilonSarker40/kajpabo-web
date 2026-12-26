"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  RefreshCw,
  Search,
  SearchX,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useNotificationStore } from "@/modules/notifications/notification.store";
import type { Notification } from "@/modules/notifications/notification.types";

import NotificationItem from "./NotificationItem";

type ReadFilter = "ALL" | "UNREAD" | "READ";

const categories = [
  { value: "ALL", label: "All categories" },
  { value: "MESSAGE", label: "Messages" },
  { value: "APPLICATION", label: "Applications" },
  { value: "JOB", label: "Jobs" },
  { value: "PROJECT", label: "Projects" },
  { value: "SERVICE", label: "Skill services" },
  { value: "HIRE_REQUEST", label: "Hire requests" },
  { value: "PROPOSAL", label: "Project proposals" },
  { value: "REVIEW", label: "Ratings & reviews" },
  { value: "SYSTEM", label: "System" },
  { value: "OTHER", label: "Other notifications" },
] as const;

type Category = (typeof categories)[number]["value"];

const categoryByType: Partial<Record<string, Category>> = {
  NEW_MESSAGE: "MESSAGE",
  NEW_APPLICATION: "APPLICATION",
  APPLICATION_UPDATE: "APPLICATION",
  APPLICATION_ACCEPTED: "APPLICATION",
  APPLICATION_REJECTED: "APPLICATION",
  APPLICATION_STATUS_UPDATED: "APPLICATION",
  APPLICATION_WITHDRAWN: "APPLICATION",

  JOB_UPDATE: "JOB",
  JOB_SUBMITTED: "JOB",
  JOB_REVIEWED: "JOB",

  PROJECT_UPDATE: "PROJECT",
  PROJECT_SUBMITTED: "PROJECT",
  PROJECT_REVIEWED: "PROJECT",

  SERVICE_UPDATE: "SERVICE",
  SERVICE_SUBMITTED: "SERVICE",
  SERVICE_REVIEWED: "SERVICE",

  HIRE_REQUEST: "HIRE_REQUEST",
  HIRE_ACCEPTED: "HIRE_REQUEST",
  HIRE_REJECTED: "HIRE_REQUEST",
  NEW_HIRE_REQUEST: "HIRE_REQUEST",
  HIRE_REQUEST_ACCEPTED: "HIRE_REQUEST",
  HIRE_REQUEST_REJECTED: "HIRE_REQUEST",
  HIRE_CANCELLED: "HIRE_REQUEST",

  NEW_PROPOSAL: "PROPOSAL",
  PROPOSAL_ACCEPTED: "PROPOSAL",
  PROPOSAL_REJECTED: "PROPOSAL",
  NEW_EMPLOYEE_REVIEW: "REVIEW",
  EMPLOYEE_REVIEW_UPDATED: "REVIEW",
  SYSTEM: "SYSTEM",
};

// New backend notifications use the Prisma enum as type and the
// more specific activity in data.event. Check the event first so
// PROJECT_UPDATE proposal events are not grouped as generic projects.
function lookupCategory(value: unknown): Category | undefined {
  return typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(categoryByType, value)
    ? categoryByType[value]
    : undefined;
}

function getNotificationCategory(notification: Notification): Category {
  return (
    lookupCategory(notification.data?.event) ??
    lookupCategory(notification.type) ??
    "OTHER"
  );
}

function getSearchText(notification: Notification): string {
  const event = notification.data?.event;

  return [
    notification.title,
    notification.body,
    notification.type.replace(/_/g, " "),
    typeof event === "string" ? event.replace(/_/g, " ") : "",
    categories.find(
      (category) => category.value === getNotificationCategory(notification),
    )?.label ?? "",
  ]
    .join(" ")
    .toLowerCase();
}

const filters: { value: ReadFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "UNREAD", label: "Unread" },
  { value: "READ", label: "Read" },
];

function count(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function createdTime(item: Notification): number {
  const timestamp = Date.parse(item.createdAt);
  return Number.isFinite(timestamp) ? timestamp : 0;
}

function isCurrentUser(userId: string): boolean {
  const auth = useAuthStore.getState();
  return auth.isInitialized && auth.isAuthenticated && auth.user?.id === userId;
}

function getErrorMessage(error: unknown): string {
  const message = useNotificationStore.getState().error;
  return (
    message ||
    (error instanceof Error
      ? error.message
      : "Unable to load notifications. Please try again.")
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  highlight = false,
  pending = false,
}: {
  label: string;
  value: number | null;
  icon: LucideIcon;
  highlight?: boolean;
  pending?: boolean;
}) {
  return (
    <div
      className={`min-w-0 rounded-xl border p-3 sm:rounded-2xl sm:p-5 ${highlight ? "border-indigo-100 bg-indigo-50/80" : "border-slate-200 bg-white"}`}
    >
      <div className="flex items-center justify-between gap-1.5">
        <p
          className={`text-xs font-medium sm:text-sm ${highlight ? "text-indigo-700" : "text-slate-600"}`}
        >
          {label}
        </p>
        <Icon
          size={17}
          aria-hidden="true"
          className={`shrink-0 ${highlight ? "text-indigo-500" : "text-slate-400"}`}
        />
      </div>
      {value === null ? (
        pending ? (
          <div
            aria-hidden="true"
            className="mt-3 h-8 w-14 rounded bg-slate-200/80 motion-safe:animate-pulse"
          />
        ) : (
          <p
            aria-label="Count unavailable"
            className="mt-3 text-2xl font-bold text-slate-400"
          >
            —
          </p>
        )
      ) : (
        <p
          className={`mt-3 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${highlight ? "text-indigo-700" : "text-slate-900"}`}
        >
          {value.toLocaleString("en-BD")}
        </p>
      )}
    </div>
  );
}

function NotificationSkeleton() {
  return (
    <div role="status" className="divide-y divide-slate-100">
      <span className="sr-only">Loading notifications...</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex items-start gap-3.5 px-4 py-5 motion-safe:animate-pulse sm:px-6"
        >
          <div className="size-11 shrink-0 rounded-xl bg-slate-100" />
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="h-3 w-24 rounded bg-slate-100" />
              <div className="h-3 w-14 rounded bg-slate-100" />
            </div>
            <div className="h-4 w-1/2 rounded bg-slate-200" />
            <div className="h-3 w-4/5 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NotificationList() {
  const userId = useAuthStore((state) => state.user?.id);
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);

  if (!initialized) {
    return (
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <NotificationSkeleton />
      </section>
    );
  }

  if (!authenticated || !userId) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <BellOff
          size={30}
          aria-hidden="true"
          className="mx-auto text-slate-400"
        />
        <p className="mt-3 text-sm text-slate-600">
          Please log in to view your notifications.
        </p>
      </section>
    );
  }

  return <NotificationContent key={userId} userId={userId} />;
}

function NotificationContent({ userId }: { userId: string }) {
  const ownerUserId = useNotificationStore((state) => state.ownerUserId);
  const notifications = useNotificationStore((state) => state.notifications);
  const unreadCount = useNotificationStore((state) => state.unreadCount);
  const total = useNotificationStore((state) => state.total);
  const page = useNotificationStore((state) => state.page);
  const totalPages = useNotificationStore((state) => state.totalPages);
  const loading = useNotificationStore((state) => state.loading);
  const storeError = useNotificationStore((state) => state.error);
  const fetchNotifications = useNotificationStore(
    (state) => state.fetchNotifications,
  );
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ReadFilter>("ALL");
  const [category, setCategory] = useState<Category>("ALL");
  const [ready, setReady] = useState(false);
  const [pendingPage, setPendingPage] = useState<number | null>(null);
  const [failedPage, setFailedPage] = useState<number | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const mountedRef = useRef(false);
  const requestBusyRef = useRef(false);
  const markingAllRef = useRef(false);

  const requestPage = useCallback(
    async (nextPage: number) => {
      if (
        !isCurrentUser(userId) ||
        requestBusyRef.current ||
        markingAllRef.current
      )
        return;
      if (!Number.isSafeInteger(nextPage) || nextPage < 1) return;

      requestBusyRef.current = true;
      setPendingPage(nextPage);
      setRequestError(null);
      setFailedPage(null);

      try {
        await fetchNotifications(nextPage);
        if (
          mountedRef.current &&
          isCurrentUser(userId) &&
          useNotificationStore.getState().ownerUserId === userId
        ) {
          setReady(true);
        }
      } catch (error) {
        if (mountedRef.current && isCurrentUser(userId)) {
          setRequestError(getErrorMessage(error));
          setFailedPage(nextPage);
        }
      } finally {
        requestBusyRef.current = false;
        if (mountedRef.current) setPendingPage(null);
      }
    },
    [fetchNotifications, userId],
  );

  // The dashboard owns the real-time notification hook; this page only loads
  // its first page and delegates refreshes/read actions to the shared store.
  useEffect(() => {
    mountedRef.current = true;
    void requestPage(1);
    return () => {
      mountedRef.current = false;
    };
  }, [requestPage]);

  // The list and its global totals must both belong to the
  // authenticated account, including when the loaded page is empty.
  const hasOwnedData = ready && ownerUserId === userId;

  const owned = useMemo(
    () =>
      hasOwnedData
        ? notifications.filter((item) => item.userId === userId)
        : [],
    [notifications, hasOwnedData, userId],
  );

  const totalCount = hasOwnedData ? count(total) : 0;
  const unreadTotal = hasOwnedData
    ? Math.min(totalCount, count(unreadCount))
    : 0;
  const readTotal = Math.max(0, totalCount - unreadTotal);
  const pages = hasOwnedData ? Math.max(1, count(totalPages)) : 1;
  const currentPage = hasOwnedData ? Math.max(1, count(page)) : 1;
  const query = search.trim().toLowerCase();
  const hasFilters = Boolean(query) || category !== "ALL" || filter !== "ALL";

  const filtered = useMemo(
    () =>
      owned
        .filter((item) => {
          if (filter === "UNREAD" && item.readAt) return false;
          if (filter === "READ" && !item.readAt) return false;

          const itemCategory = getNotificationCategory(item);
          if (category !== "ALL" && itemCategory !== category) return false;

          return !query || getSearchText(item).includes(query);
        })
        .sort(
          (a, b) => createdTime(b) - createdTime(a) || b.id.localeCompare(a.id),
        ),
    [owned, filter, category, query],
  );

  const busy = loading || pendingPage !== null || markingAll;
  const initialLoading =
    !hasOwnedData && !(ownerUserId === userId && (requestError || storeError));
  const changingPage = pendingPage !== null && pendingPage !== currentPage;
  const showSkeleton = initialLoading || changingPage;
  const error = ownerUserId === userId ? requestError || storeError : null;

  function resetFilters() {
    setSearch("");
    setCategory("ALL");
    setFilter("ALL");
  }

  function refresh() {
    if (busy) return;
    void requestPage(failedPage ?? (hasOwnedData ? currentPage : 1));
  }

  function changePage(next: number) {
    if (busy || next === currentPage || next < 1 || next > pages) return;
    void requestPage(next);
  }

  async function handleRead(id: string) {
    if (
      !isCurrentUser(userId) ||
      markingAllRef.current ||
      useNotificationStore.getState().ownerUserId !== userId ||
      !useNotificationStore
        .getState()
        .notifications.some((item) => item.id === id && item.userId === userId)
    ) {
      throw new Error("Notification unavailable.");
    }

    await markAsRead(id);
  }

  async function handleMarkAll() {
    if (
      !hasOwnedData ||
      busy ||
      unreadTotal === 0 ||
      markingAllRef.current ||
      requestBusyRef.current ||
      !isCurrentUser(userId)
    )
      return;

    markingAllRef.current = true;
    setMarkingAll(true);
    setRequestError(null);
    setFailedPage(null);

    try {
      await markAllAsRead();
      if (mountedRef.current && isCurrentUser(userId)) {
        toast.success("Notifications marked as read");
      }
    } catch (error) {
      if (mountedRef.current && isCurrentUser(userId)) {
        setRequestError(getErrorMessage(error));
        toast.error("Unable to mark notifications as read");
      }
    } finally {
      markingAllRef.current = false;
      if (mountedRef.current) setMarkingAll(false);
    }
  }

  return (
    <section className="space-y-5" aria-label="Notifications">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Notifications
          </h1>
          <p className="mt-1.5 text-sm leading-6 text-slate-500">
            Updates about your jobs, projects, services, applications and
            messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={refresh}
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              aria-hidden="true"
              className={loading || pendingPage !== null ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void handleMarkAll()}
            disabled={!hasOwnedData || busy || unreadTotal === 0}
            title="Mark every notification in your account as read"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {markingAll ? (
              <Loader2 size={16} aria-hidden="true" className="animate-spin" />
            ) : (
              <CheckCheck size={18} aria-hidden="true" />
            )}
            {markingAll ? "Marking..." : "Mark all as read"}
          </button>
        </div>
      </header>

      <div
        className="grid grid-cols-3 gap-2 sm:gap-4"
        aria-label="Account notification totals"
      >
        <Stat
          label="Total"
          value={hasOwnedData ? totalCount : null}
          icon={Bell}
          pending={initialLoading}
        />
        <Stat
          label="Unread"
          value={hasOwnedData ? unreadTotal : null}
          icon={Mail}
          highlight
          pending={initialLoading}
        />
        <Stat
          label="Read"
          value={hasOwnedData ? readTotal : null}
          icon={CheckCheck}
          pending={initialLoading}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 pt-4 sm:px-6 sm:pt-5">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]">
            <div className="relative">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                aria-label="Search this notification page"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search notifications..."
                className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-500/10 [&::-webkit-search-cancel-button]:appearance-none"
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
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value as Category)}
              aria-label="Notification category"
              className="h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
            >
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p>Search and filters apply to the current page.</p>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="shrink-0 font-semibold text-indigo-700 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Read status"
            className="mt-1 flex items-center gap-6"
          >
            {filters.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={`border-b-2 px-1 pb-3 pt-2 text-sm font-semibold transition focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${filter === item.value ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-900"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-3.5 sm:mx-6"
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5 text-sm text-red-700">
              <AlertCircle
                size={18}
                aria-hidden="true"
                className="mt-0.5 shrink-0"
              />
              <p className="break-words">{error}</p>
            </div>
            <button
              type="button"
              onClick={refresh}
              disabled={busy}
              className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              {failedPage !== null ? "Try again" : "Refresh"}
            </button>
          </div>
        )}

        {showSkeleton ? (
          <NotificationSkeleton />
        ) : hasOwnedData && filtered.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <NotificationItem
                key={item.id}
                notification={item}
                onRead={handleRead}
              />
            ))}
          </div>
        ) : hasOwnedData && !error ? (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 py-12 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
              {totalCount === 0 ? (
                <BellOff size={30} strokeWidth={1.6} />
              ) : filter === "UNREAD" && !unreadTotal ? (
                <CheckCheck size={30} strokeWidth={1.6} />
              ) : (
                <SearchX size={30} strokeWidth={1.6} />
              )}
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {totalCount === 0
                ? "No notifications yet"
                : filter === "UNREAD" && !unreadTotal
                  ? "You're all caught up"
                  : "No matching notifications on this page"}
            </h3>
            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {totalCount === 0
                ? "New updates about your activity will appear here."
                : filter === "UNREAD" && !unreadTotal
                  ? "You have no unread notifications in your account."
                  : "Try different filters or check another page."}
            </p>
            {hasFilters && totalCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : null}

        {hasOwnedData && totalCount > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-6">
            <div>
              <p className="text-sm font-medium text-slate-700">
                Page {currentPage} of {pages}
              </p>
              <p className="mt-1 text-xs text-slate-500" aria-live="polite">
                {changingPage
                  ? `Loading page ${pendingPage}...`
                  : `Showing ${filtered.length} of ${owned.length} on this page`}
              </p>
            </div>
            {pages > 1 && (
              <nav
                className="flex items-center gap-2"
                aria-label="Notification pages"
              >
                <button
                  type="button"
                  onClick={() => changePage(currentPage - 1)}
                  disabled={busy || currentPage <= 1}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40 sm:text-sm"
                >
                  <ChevronLeft size={16} aria-hidden="true" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => changePage(currentPage + 1)}
                  disabled={busy || currentPage >= pages}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40 sm:text-sm"
                >
                  Next <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            )}
          </footer>
        )}
      </div>
    </section>
  );
}
