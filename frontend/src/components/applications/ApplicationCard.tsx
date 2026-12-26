"use client";

import { useId, useRef, useState } from "react";

import Link from "next/link";

import {
  BriefcaseBusiness,
  Building2,
  MapPin,
  CalendarDays,
  Clock3,
  ArrowUpRight,
  Undo2,
  AlertTriangle,
  Loader2,
  X,
} from "lucide-react";

import { toast } from "sonner";

import { useAuthStore } from "@/modules/auth/auth.store";

import { useApplicationStore } from "@/modules/applications/application.store";

import type { Application } from "@/modules/applications/application.types";

import {
  formatApplicationDate,
  getApplicationStatusDescription,
  canWithdrawApplication,
} from "@/modules/applications/application.constants";

import ApplicationStatusBadge from "./ApplicationStatusBadge";

// ==========================================
// PROPS
// ==========================================

interface ApplicationCardProps {
  application: Application;

  onWithdraw?: (applicationId: string) => void | Promise<void>;

  className?: string;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function ApplicationCard({
  application,

  onWithdraw,

  className = "",
}: ApplicationCardProps) {
  // ========================================
  // AUTH STATE
  // ========================================

  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  // ========================================
  // APPLICATION STORE
  // ========================================

  const withdrawApplication = useApplicationStore(
    (state) => state.withdrawApplication,
  );

  const submitting = useApplicationStore((state) => state.submitting);

  // ========================================
  // COMPONENT STATE
  // ========================================

  const [withdrawing, setWithdrawing] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const requestRef = useRef(false);

  const dialogTitleId = useId();

  const dialogDescriptionId = useId();

  // ========================================
  // APPLICATION INFORMATION
  // ========================================

  const job = application.job;

  const jobTitle = job?.title || "Job Application";

  const employerName = job?.client?.name || "Employer";

  const location = job?.district || "Location not specified";

  const employmentType = job?.employmentType
    ? job.employmentType
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Not specified";

  const statusDescription = getApplicationStatusDescription(application.status);

  // ========================================
  // JOB DETAILS URL
  // ========================================

  const jobIdentifier = job?.slug || job?.id || application.jobId;

  const jobHref = `/jobs/${encodeURIComponent(jobIdentifier)}`;

  const canViewJob =
    Boolean(jobIdentifier) && (!job?.status || job.status === "PUBLISHED");

  // ========================================
  // APPLICATION PERMISSIONS
  // ========================================

  const isOwner =
    isAuthenticated &&
    user?.role === "EMPLOYEE" &&
    user.id === application.employeeId;

  const allowWithdraw = isOwner && canWithdrawApplication(application.status);

  const isBusy = submitting || withdrawing;

  // ========================================
  // OPEN WITHDRAW CONFIRMATION
  // ========================================

  function openWithdrawDialog() {
    if (!allowWithdraw || isBusy) {
      return;
    }

    dialogRef.current?.showModal();
  }

  // ========================================
  // CLOSE WITHDRAW CONFIRMATION
  // ========================================

  function closeWithdrawDialog() {
    if (requestRef.current) {
      return;
    }

    dialogRef.current?.close();
  }

  // ========================================
  // WITHDRAW APPLICATION HANDLER
  // ========================================

  async function handleWithdraw() {
    if (!allowWithdraw || isBusy || requestRef.current) {
      return;
    }

    requestRef.current = true;

    setWithdrawing(true);

    try {
      if (onWithdraw) {
        await onWithdraw(application.id);
      } else {
        await withdrawApplication(application.id);
      }

      dialogRef.current?.close();

      toast.success("Application withdrawn successfully.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to withdraw your application.",
      );
    } finally {
      requestRef.current = false;

      setWithdrawing(false);
    }
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      <article
        className={[
          "group overflow-hidden rounded-2xl",
          "border border-slate-200 bg-white",
          "shadow-sm transition-all duration-200",
          "hover:border-blue-200 hover:shadow-md",
          className,
        ].join(" ")}
      >
        <div className="p-5 sm:p-6">
          {/* ==================================
              APPLICATION HEADER
          ================================== */}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            {/* JOB INFORMATION */}

            <div className="flex min-w-0 items-start gap-4">
              {/* EMPLOYER ICON */}

              <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600 sm:size-16">
                <Building2 size={28} />
              </div>

              {/* JOB TITLE */}

              <div className="min-w-0 flex-1">
                {canViewJob ? (
                  <Link
                    href={jobHref}
                    className="line-clamp-2 text-lg font-bold leading-6 text-slate-900 transition hover:text-blue-600"
                  >
                    {jobTitle}
                  </Link>
                ) : (
                  <h2 className="line-clamp-2 text-lg font-bold leading-6 text-slate-900">
                    {jobTitle}
                  </h2>
                )}

                <p className="mt-1.5 text-sm font-medium text-slate-500">
                  {employerName}
                </p>

                {/* EMPLOYMENT TYPE */}

                <span className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <BriefcaseBusiness size={13} />

                  {employmentType}
                </span>
              </div>
            </div>

            {/* STATUS BADGE */}

            <ApplicationStatusBadge
              status={application.status}
              showIcon
              size="md"
            />
          </div>

          {/* ==================================
              APPLICATION DETAILS
          ================================== */}

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* LOCATION */}

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <MapPin size={15} className="text-blue-500" />
                Job Location
              </div>

              <p className="mt-2 break-words text-sm font-semibold text-slate-800">
                {location}
              </p>
            </div>

            {/* APPLICATION DATE */}

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CalendarDays size={15} className="text-blue-500" />
                Applied On
              </div>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {formatApplicationDate(application.appliedAt)}
              </p>
            </div>

            {/* LAST UPDATED */}

            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Clock3 size={15} className="text-blue-500" />
                Last Updated
              </div>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {formatApplicationDate(application.updatedAt)}
              </p>
            </div>
          </div>

          {/* ==================================
              APPLICATION STATUS DESCRIPTION
          ================================== */}

          <div
            className={[
              "mt-5 rounded-xl border px-4 py-3",
              application.status === "ACCEPTED"
                ? "border-emerald-100 bg-emerald-50"
                : application.status === "REJECTED"
                  ? "border-red-100 bg-red-50"
                  : application.status === "WITHDRAWN"
                    ? "border-slate-200 bg-slate-50"
                    : "border-blue-100 bg-blue-50/70",
            ].join(" ")}
          >
            <p
              className={[
                "text-sm leading-6",
                application.status === "ACCEPTED"
                  ? "text-emerald-700"
                  : application.status === "REJECTED"
                    ? "text-red-700"
                    : application.status === "WITHDRAWN"
                      ? "text-slate-600"
                      : "text-blue-700",
              ].join(" ")}
            >
              {statusDescription}
            </p>
          </div>

          {/* UNAVAILABLE JOB MESSAGE */}

          {!canViewJob && (
            <p className="mt-3 text-xs text-slate-500">
              This job listing is currently unavailable for public viewing.
            </p>
          )}
        </div>

        {/* ====================================
            APPLICATION FOOTER
        ==================================== */}

        {(canViewJob || allowWithdraw) && (
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            {/* VIEW JOB DETAILS */}

            {canViewJob && (
              <Link
                href={jobHref}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
              >
                View Job Details
                <ArrowUpRight size={16} />
              </Link>
            )}

            {/* WITHDRAW APPLICATION */}

            {allowWithdraw && (
              <button
                type="button"
                onClick={openWithdrawDialog}
                disabled={isBusy}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {withdrawing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Undo2 size={16} />
                )}

                {withdrawing ? "Withdrawing..." : "Withdraw Application"}
              </button>
            )}
          </div>
        )}
      </article>

      {/* ======================================
          WITHDRAW CONFIRMATION MODAL
      ====================================== */}

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescriptionId}
        onCancel={(event) => {
          if (requestRef.current) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
      >
        <div className="relative p-6">
          {/* CLOSE BUTTON */}

          <button
            type="button"
            onClick={closeWithdrawDialog}
            disabled={withdrawing}
            aria-label="Close confirmation dialog"
            className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
          >
            <X size={20} />
          </button>

          {/* WARNING ICON */}

          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle size={30} />
          </div>

          {/* MODAL HEADER */}

          <div className="mt-5 text-center">
            <h2 id={dialogTitleId} className="text-xl font-bold text-slate-900">
              Withdraw Application?
            </h2>

            <p
              id={dialogDescriptionId}
              className="mt-3 text-sm leading-6 text-slate-500"
            >
              Are you sure you want to withdraw your application for{" "}
              <strong className="font-semibold text-slate-800">
                {jobTitle}
              </strong>
              ?
            </p>
          </div>

          {/* WARNING MESSAGE */}

          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs leading-5 text-amber-800">
              This application will be marked as withdrawn and will no longer be
              active. This action cannot be undone from your dashboard.
            </p>
          </div>

          {/* MODAL ACTIONS */}

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={closeWithdrawDialog}
              disabled={withdrawing}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleWithdraw}
              disabled={isBusy || !allowWithdraw}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {withdrawing ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Withdrawing...
                </>
              ) : (
                "Yes, Withdraw"
              )}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
