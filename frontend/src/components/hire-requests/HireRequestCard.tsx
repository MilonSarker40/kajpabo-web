"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageCircle,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";

import type {
  HireRequest,
  HireRequestRole,
} from "@/modules/hire-requests/hire-request.types";

import {
  canRespondToHireRequest,
  canCancelHireRequest,
  canOpenHireConversation,
  formatHireRequestBudget,
  formatHireRequestDate,
  getHireRequestServiceHref,
  HIRE_REQUEST_ROUTES,
  isHireRequestOwner,
} from "@/modules/hire-requests/hire-request.constants";

import HireRequestStatusBadge from "./HireRequestStatusBadge";
import CompanyInfo from "./CompanyInfo";

// ==========================================
// TYPES
// ==========================================

interface Props {
  request: HireRequest;
  role: HireRequestRole;

  // Optional for compatibility with the existing HireRequestList.
  currentUserId?: string;

  busy?: boolean;
  disabled?: boolean;

  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
  onCancel?: (id: string) => void;
}

const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-50";

// ==========================================
// INFORMATION ITEM
// ==========================================

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-indigo-500" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-500">{label}</dt>
        <dd className="mt-1 break-words text-sm font-semibold text-slate-900">
          {value}
        </dd>
      </div>
    </div>
  );
}

// ==========================================
// HIRE REQUEST CARD
// ==========================================

export default function HireRequestCard({
  request,
  role,
  currentUserId,
  busy = false,
  disabled = false,
  onAccept,
  onReject,
  onCancel,
}: Props) {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // The actual authenticated account must match the supplied role
  // and (if provided) the account ID from the containing list.
  const actorId =
    isInitialized &&
    isAuthenticated &&
    user?.role === role &&
    user.id &&
    (currentUserId === undefined || currentUserId === user.id)
      ? user.id
      : "";

  const isOwner = isHireRequestOwner(request, role, actorId);
  const canRespond = canRespondToHireRequest(request, role, actorId);
  const canCancel = canCancelHireRequest(request, role, actorId);
  const canOpenConversation = canOpenHireConversation(request, role, actorId);

  const conversationId = request.conversation?.id;
  const service = request.skillService;
  const serviceHref = getHireRequestServiceHref(service);
  const serviceTitle = service?.title?.trim() || "Skill Service";

  const providerName = request.receiver?.name?.trim() || "Unknown Professional";

  const unavailable = busy || disabled;

  const showAccept = canRespond && Boolean(onAccept);
  const showReject = canRespond && Boolean(onReject);
  const showCancel = canCancel && Boolean(onCancel);
  const showChat = canOpenConversation && Boolean(conversationId);

  const showActions = showAccept || showReject || showCancel || showChat;

  // Don't render an account's request in another account's dashboard.
  // The backend remains responsible for authorization.
  if (!isOwner) return null;

  return (
    <article
      aria-busy={busy}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200"
    >
      {/* HEADER */}
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 sm:size-12">
              <BriefcaseBusiness size={23} aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <h2 className="break-words text-lg font-bold leading-6 text-slate-900">
                {request.title}
              </h2>

              {service ? (
                serviceHref ? (
                  <Link
                    href={serviceHref}
                    className="mt-1.5 inline-flex max-w-full items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
                  >
                    <span className="min-w-0 truncate" title={serviceTitle}>
                      {serviceTitle}
                    </span>
                    <ArrowUpRight
                      size={14}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                ) : (
                  <p className="mt-1.5 break-words text-sm text-slate-500">
                    {serviceTitle} · Service unavailable publicly
                  </p>
                )
              ) : (
                <p className="mt-1.5 text-xs text-slate-500">
                  Service details unavailable
                </p>
              )}
            </div>
          </div>

          <HireRequestStatusBadge status={request.status} />
        </div>

        {/* RELATED CLIENT OR SERVICE PROVIDER */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="mb-2 text-xs font-medium text-slate-500">
            {role === "EMPLOYEE" ? "Requested by" : "Service provider"}
          </p>

          {role === "EMPLOYEE" ? (
            <CompanyInfo sender={request.sender} />
          ) : (
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
                <UserRound size={21} aria-hidden="true" />
              </div>
              <p className="min-w-0 break-words text-sm font-semibold text-slate-900">
                {providerName}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* PROJECT INFORMATION */}
      <div className="space-y-5 p-5 sm:p-6">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Project Description
          </h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {request.description}
          </p>
        </div>

        <dl className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-3">
          <InfoItem
            icon={<Wallet size={18} />}
            label="Project Budget"
            value={formatHireRequestBudget(request.budget, request.currency)}
          />

          <InfoItem
            icon={<CalendarDays size={18} />}
            label="Project Deadline"
            value={formatHireRequestDate(request.deadline)}
          />

          <InfoItem
            icon={<Clock3 size={18} />}
            label="Request Date"
            value={formatHireRequestDate(request.createdAt)}
          />
        </dl>

        {/* CONVERSATION STATE */}
        {request.status === "ACCEPTED" && !conversationId && (
          <p
            role="status"
            className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800"
          >
            Conversation details are not available yet. Refresh your hire
            requests.
          </p>
        )}

        {/* ROLE-BASED ACTIONS */}
        {(showActions || busy) && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            {busy && (
              <span
                role="status"
                className="inline-flex items-center gap-2 text-xs font-medium text-indigo-600"
              >
                <Loader2
                  size={15}
                  className="animate-spin"
                  aria-hidden="true"
                />
                Processing...
              </span>
            )}

            {!busy && (
              <>
                {showAccept && (
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onAccept?.(request.id)}
                    className={`${primaryButton} bg-emerald-600 hover:bg-emerald-700`}
                  >
                    <CheckCircle2 size={16} aria-hidden="true" /> Accept Request
                  </button>
                )}

                {showReject && (
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onReject?.(request.id)}
                    className={`${outlineButton} border-red-200 text-red-600 hover:bg-red-50`}
                  >
                    <XCircle size={16} aria-hidden="true" /> Reject Request
                  </button>
                )}

                {showCancel && (
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onCancel?.(request.id)}
                    className={`${outlineButton} border-red-200 text-red-600 hover:bg-red-50`}
                  >
                    <XCircle size={16} aria-hidden="true" /> Cancel Request
                  </button>
                )}

                {/* Accepted requests can be opened by either participant. */}
                {showChat && conversationId && (
                  <Link
                    href={HIRE_REQUEST_ROUTES.CONVERSATION(conversationId)}
                    className={`${primaryButton} bg-indigo-600 hover:bg-indigo-700`}
                  >
                    <MessageCircle size={17} aria-hidden="true" /> Open
                    Conversation
                  </Link>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
