"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";

import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";

import HireRequestForm from "./HireRequestForm";

import { useAuthStore } from "@/modules/auth/auth.store";

import { useHireRequestStore } from "@/modules/hire-requests/hire-request.store";

import { HIRE_REQUEST_ROUTES } from "@/modules/hire-requests/hire-request.constants";

// ==========================================
// TYPES
// ==========================================

interface Props {
  skillServiceId: string;
  serviceTitle: string;
  disabled?: boolean;
}

// ==========================================
// HIRE REQUEST BUTTON
// ==========================================

export default function HireRequestButton({
  skillServiceId,
  serviceTitle,
  disabled = false,
}: Props) {
  const headingId = useId();

  const dialogRef = useRef<HTMLDialogElement>(null);

  const [open, setOpen] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const user = useAuthStore((state) => state.user);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const submitting = useHireRequestStore((state) => state.submitting);

  const canHire =
    isInitialized &&
    isAuthenticated &&
    user?.role === "CLIENT" &&
    Boolean(user.id) &&
    Boolean(skillServiceId.trim());

  const unavailable = disabled || submitting || !canHire;

  // ========================================
  // OPEN MODAL
  // ========================================

  function openModal() {
    if (unavailable || useHireRequestStore.getState().submitting) {
      return;
    }

    const dialog = dialogRef.current;

    if (!dialog || dialog.open) return;

    setSubmitted(false);
    setOpen(true);

    dialog.showModal();
  }

  // ========================================
  // CLOSE MODAL
  // ========================================

  function closeModal() {
    if (useHireRequestStore.getState().submitting) {
      return;
    }

    dialogRef.current?.close();
  }

  // ========================================
  // RESET MODAL STATE
  // ========================================

  function handleClose() {
    setOpen(false);
    setSubmitted(false);
  }

  // ========================================
  // SUCCESS HANDLER
  // ========================================

  function handleSuccess() {
    setSubmitted(true);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <>
      {/* HIRE BUTTON */}

      <button
        type="button"
        disabled={unavailable}
        onClick={openModal}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/15 transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
      >
        <BriefcaseBusiness size={18} aria-hidden="true" />
        Hire This Professional
      </button>

      {/* HIRE REQUEST MODAL */}

      <dialog
        ref={dialogRef}
        aria-labelledby={headingId}
        onClose={handleClose}
        onCancel={(event) => {
          event.preventDefault();
          closeModal();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeModal();
          }
        }}
        className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
      >
        <div className="min-w-0">
          {/* MODAL HEADER */}

          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-100 bg-white px-5 py-4 sm:px-7">
            <div className="min-w-0">
              <h2
                id={headingId}
                className="text-lg font-extrabold text-slate-900"
              >
                {submitted ? "Request Submitted" : "Send Hire Request"}
              </h2>

              {!submitted && (
                <p className="mt-1 text-xs text-slate-500">
                  Tell the professional about your project.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={closeModal}
              aria-label="Close hire request"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X size={21} />
            </button>
          </div>

          {/* MODAL CONTENT */}

          {open && (
            <>
              {submitted ? (
                /* SUCCESS STATE */

                <div className="px-6 py-12 text-center sm:px-10">
                  <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={42} />
                  </div>

                  <h3
                    role="status"
                    className="mt-5 text-2xl font-extrabold text-slate-900"
                  >
                    Hire Request Sent!
                  </h3>

                  <p className="mx-auto mt-3 max-w-md break-words text-sm leading-7 text-slate-500">
                    Your request for{" "}
                    <strong className="text-slate-800">{serviceTitle}</strong>{" "}
                    has been submitted successfully. The professional can now
                    review your project details.
                  </p>

                  <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      Done
                    </button>

                    <Link
                      href={HIRE_REQUEST_ROUTES.CLIENT}
                      onClick={closeModal}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
                    >
                      My Hire Requests
                      <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
              ) : (
                /* HIRE REQUEST FORM */

                <div className="p-5 sm:p-7">
                  <div className="mb-5 flex items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-600">
                      <BriefcaseBusiness size={20} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-indigo-600">
                        Selected Service
                      </p>

                      <p className="mt-1 break-words text-sm font-bold text-slate-900">
                        {serviceTitle}
                      </p>
                    </div>
                  </div>

                  {submitting && (
                    <p
                      role="status"
                      className="mb-4 flex items-center gap-2 text-xs text-indigo-600"
                    >
                      <Loader2 size={15} className="animate-spin" />
                      Sending your hire request...
                    </p>
                  )}

                  <HireRequestForm
                    key={skillServiceId}
                    skillServiceId={skillServiceId}
                    serviceTitle={serviceTitle}
                    onSuccess={handleSuccess}
                    onCancel={closeModal}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
