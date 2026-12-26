"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Inbox,
  Loader2,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useHireRequestStore } from "@/modules/hire-requests/hire-request.store";
import type {
  HireRequest,
  HireRequestRole,
  HireRequestStatus,
} from "@/modules/hire-requests/hire-request.types";
import {
  canCancelHireRequest,
  canRespondToHireRequest,
  isHireRequestOwner,
} from "@/modules/hire-requests/hire-request.constants";

import HireRequestCard from "./HireRequestCard";

// ==========================================
// TYPES & FILTERS
// ==========================================

interface Props {
  role: HireRequestRole;
  currentUserId: string;
}

type Filter = "ALL" | HireRequestStatus;

const FILTERS: ReadonlyArray<{ value: Filter; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "ACCEPTED", label: "Accepted" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "COMPLETED", label: "Completed" },
];

const EMPTY_REQUESTS: HireRequest[] = [];

// ==========================================
// ACCOUNT VERIFICATION
// ==========================================

export default function HireRequestList({ role, currentUserId }: Props) {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return <LoadingState message="Checking your account..." />;
  }

  if (
    !isAuthenticated ||
    !user?.id ||
    user.id !== currentUserId ||
    user.role !== role
  ) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
      >
        You are not authorized to view these hire requests.
      </div>
    );
  }

  // A different account gets a fresh list and filter state.
  return (
    <AccountHireRequestList
      key={JSON.stringify([currentUserId, role])}
      role={role}
      currentUserId={currentUserId}
    />
  );
}

// ==========================================
// ACCOUNT-SCOPED REQUEST LIST
// ==========================================

function AccountHireRequestList({ role, currentUserId }: Props) {
  const ownerId = useHireRequestStore((state) => state.ownerId);
  const requests = useHireRequestStore((state) => state.requests);
  const loading = useHireRequestStore((state) => state.loading);
  const submitting = useHireRequestStore((state) => state.submitting);
  const busyId = useHireRequestStore((state) => state.busyId);
  const error = useHireRequestStore((state) => state.error);
  const loadError = useHireRequestStore((state) => state.loadError);
  const successMessage = useHireRequestStore((state) => state.successMessage);

  const fetchMine = useHireRequestStore((state) => state.fetchMine);
  const respond = useHireRequestStore((state) => state.respond);
  const cancel = useHireRequestStore((state) => state.cancel);
  const clearMessages = useHireRequestStore((state) => state.clearMessages);

  const [filter, setFilter] = useState<Filter>("ALL");
  const [initialFetchFinished, setInitialFetchFinished] = useState(false);

  const isCurrentAccount = ownerId === currentUserId;
  const scopedRequests = isCurrentAccount ? requests : EMPTY_REQUESTS;
  const isLoading = isCurrentAccount && loading;
  const isSubmitting = isCurrentAccount && submitting;
  const scopedLoadError = isCurrentAccount ? loadError : null;
  const scopedError = isCurrentAccount ? error : null;
  const scopedSuccess = isCurrentAccount ? successMessage : null;

  useEffect(() => {
    let active = true;

    void fetchMine()
      .catch(() => undefined)
      .finally(() => {
        if (active) setInitialFetchFinished(true);
      });

    return () => {
      active = false;
    };
  }, [currentUserId, role, fetchMine]);

  const myRequests = useMemo(
    () =>
      scopedRequests
        .filter((request) => isHireRequestOwner(request, role, currentUserId))
        .sort((a, b) => {
          const aTime = Date.parse(a.createdAt);
          const bTime = Date.parse(b.createdAt);
          return (
            (Number.isFinite(bTime) ? bTime : 0) -
            (Number.isFinite(aTime) ? aTime : 0)
          );
        }),
    [scopedRequests, role, currentUserId],
  );

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      ALL: myRequests.length,
      PENDING: 0,
      ACCEPTED: 0,
      REJECTED: 0,
      CANCELLED: 0,
      COMPLETED: 0,
    };

    for (const request of myRequests) {
      if (Object.prototype.hasOwnProperty.call(result, request.status)) {
        result[request.status]++;
      }
    }

    return result;
  }, [myRequests]);

  const filteredRequests = useMemo(
    () =>
      filter === "ALL"
        ? myRequests
        : myRequests.filter((request) => request.status === filter),
    [myRequests, filter],
  );

  const initialLoading = !initialFetchFinished || !isCurrentAccount;
  const showLoading = initialLoading || (isLoading && myRequests.length === 0);
  const statsReady =
    !showLoading && (!scopedLoadError || myRequests.length > 0);

  // ========================================
  // REFRESH
  // ========================================

  async function handleRefresh() {
    if (isLoading || isSubmitting) return;

    clearMessages();

    try {
      await fetchMine();
    } catch {
      // The store exposes loadError for retry feedback.
    }
  }

  // ========================================
  // REQUEST ACTIONS
  // ========================================

  async function handleAction(
    id: string,
    action: "ACCEPTED" | "REJECTED" | "CANCELLED",
  ) {
    // Read the latest store and auth state instead of trusting
    // the status captured during a previous render.
    const auth = useAuthStore.getState();
    const state = useHireRequestStore.getState();

    if (
      !auth.isAuthenticated ||
      auth.user?.id !== currentUserId ||
      auth.user?.role !== role ||
      state.ownerId !== currentUserId ||
      state.submitting ||
      state.loading ||
      Boolean(state.loadError)
    ) {
      return;
    }

    const request = state.requests.find((item) => item.id === id);
    if (!request) return;

    const allowed =
      action === "CANCELLED"
        ? canCancelHireRequest(request, role, currentUserId)
        : canRespondToHireRequest(request, role, currentUserId);

    if (!allowed) return;

    const question =
      action === "ACCEPTED"
        ? "Accept this hire request and start a conversation?"
        : action === "REJECTED"
          ? "Reject this hire request?"
          : "Cancel this hire request?";

    if (!window.confirm(question)) return;

    clearMessages();

    try {
      if (action === "CANCELLED") {
        await cancel(id);
      } else {
        await respond(id, action);
      }
    } catch {
      // Preserve the store's mutation error for the alert below.
    }
  }

  return (
    <div className="space-y-6">
      {/* REQUEST SUMMARY */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Total Requests"
          value={counts.ALL}
          ready={statsReady}
          icon={<BriefcaseBusiness size={19} />}
          tone="bg-indigo-50 text-indigo-600"
        />
        <Stat
          label="Pending"
          value={counts.PENDING}
          ready={statsReady}
          icon={<Clock3 size={19} />}
          tone="bg-amber-50 text-amber-600"
        />
        <Stat
          label="Accepted"
          value={counts.ACCEPTED}
          ready={statsReady}
          icon={<CheckCircle2 size={19} />}
          tone="bg-emerald-50 text-emerald-600"
        />
        <Stat
          label="Rejected"
          value={counts.REJECTED}
          ready={statsReady}
          icon={<XCircle size={19} />}
          tone="bg-red-50 text-red-600"
        />
      </div>

      {/* FILTERS & REFRESH */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900">Hire Requests</h2>
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={initialLoading || isLoading || isSubmitting}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={15}
              className={isLoading ? "animate-spin" : ""}
              aria-hidden="true"
            />
            {isLoading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div
          className="flex gap-2 overflow-x-auto pb-1"
          aria-label="Filter requests"
        >
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                filter === value
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  filter === value ? "bg-white/20" : "bg-white text-slate-500"
                }`}
              >
                {statsReady ? counts[value] : "—"}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* LOAD ERROR: NEVER SHOW A FALSE EMPTY STATE */}
      {scopedLoadError && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2 text-sm text-red-700">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Unable to refresh hire requests</p>
              <p className="mt-1 break-words">{scopedLoadError}</p>
              {myRequests.length > 0 && (
                <p className="mt-1 text-xs">
                  Showing the last loaded requests.
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleRefresh()}
            className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            Try Again
          </button>
        </div>
      )}

      {/* MUTATION FEEDBACK */}
      {scopedError && scopedError !== scopedLoadError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p className="break-words">{scopedError}</p>
          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss error"
            className="shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      )}

      {scopedSuccess && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <span className="flex items-start gap-2">
            <CheckCircle2
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            {scopedSuccess}
          </span>
          <button
            type="button"
            onClick={clearMessages}
            aria-label="Dismiss message"
            className="shrink-0"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div aria-busy={showLoading || isLoading}>
        {showLoading ? (
          <LoadingState message="Loading hire requests..." />
        ) : scopedLoadError &&
          filteredRequests.length === 0 ? null : filteredRequests.length ===
          0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-indigo-50 text-indigo-500">
              <Inbox size={26} aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {filter === "ALL"
                ? "No hire requests yet"
                : "No matching requests"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">
              {filter !== "ALL"
                ? "Try another status to view your hire requests."
                : role === "CLIENT"
                  ? "Explore available skill services and send a hire request to a professional."
                  : "New hiring requests from clients will appear here."}
            </p>
            {filter !== "ALL" ? (
              <button
                type="button"
                onClick={() => setFilter("ALL")}
                className="mt-5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
              >
                View All Requests
              </button>
            ) : role === "CLIENT" ? (
              <Link
                href="/skills"
                className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Browse Services
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRequests.map((request) => (
              <HireRequestCard
                key={request.id}
                request={request}
                role={role}
                currentUserId={currentUserId}
                busy={isSubmitting && busyId === request.id}
                disabled={isSubmitting || isLoading || Boolean(scopedLoadError)}
                onAccept={(id) => void handleAction(id, "ACCEPTED")}
                onReject={(id) => void handleAction(id, "REJECTED")}
                onCancel={(id) => void handleAction(id, "CANCELLED")}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// SHARED UI
// ==========================================

function LoadingState({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white p-10 text-sm text-slate-500"
    >
      <Loader2
        size={26}
        className="animate-spin text-indigo-600"
        aria-hidden="true"
      />
      {message}
    </div>
  );
}

function Stat({
  label,
  value,
  ready,
  icon,
  tone,
}: {
  label: string;
  value: number;
  ready: boolean;
  icon: ReactNode;
  tone: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div
        className={`flex size-10 items-center justify-center rounded-lg ${tone}`}
        aria-hidden="true"
      >
        {icon}
      </div>
      <p className="mt-3 text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
        {ready ? value.toLocaleString("en-BD") : "—"}
      </p>
    </div>
  );
}
