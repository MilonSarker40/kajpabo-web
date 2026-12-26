"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  LockKeyhole,
  RefreshCw,
  XCircle,
} from "lucide-react";

import { useAuthStore } from "@/modules/auth/auth.store";
import { applicationApi } from "@/modules/applications/application.api";
import { useApplicationStore } from "@/modules/applications/application.store";

// ==========================================
// TYPES
// ==========================================

interface ApplyJobButtonProps {
  jobId: string;
  disabled?: boolean;
}

type ApplicationCheck =
  | { employeeId: string; status: "checking" | "error" }
  | { employeeId: string; status: "ready"; jobIds: Set<string> };

// ==========================================
// SHARE CONCURRENT API REQUESTS
// No permanent cache: a new check reads the server.
// ==========================================

const pendingRequests = new Map<string, Promise<Set<string>>>();

function getAppliedJobIds(employeeId: string): Promise<Set<string>> {
  const existing = pendingRequests.get(employeeId);

  if (existing) return existing;

  const request = applicationApi
    .getMyApplications()
    .then((applications) => {
      if (!Array.isArray(applications)) {
        throw new Error("Invalid application list.");
      }

      return new Set(
        applications
          .filter((application) => application.employeeId === employeeId)
          .map((application) => application.jobId),
      );
    })
    .finally(() => {
      pendingRequests.delete(employeeId);
    });

  pendingRequests.set(employeeId, request);

  return request;
}

const BUTTON_CLASS =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3 text-center text-sm font-semibold transition";

// ==========================================
// APPLY JOB BUTTON
// ==========================================

export default function ApplyJobButton({
  jobId,
  disabled = false,
}: ApplyJobButtonProps) {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitialized = useAuthStore((state) => state.isInitialized);

  const employeeId =
    isInitialized && isAuthenticated && user?.role === "EMPLOYEE"
      ? user.id
      : null;

  // Reflect successful submissions from the existing Zustand store.
  const appliedInStore = useApplicationStore((state) =>
    Boolean(
      employeeId &&
      state.applications.some(
        (application) =>
          application.employeeId === employeeId && application.jobId === jobId,
      ),
    ),
  );

  const [check, setCheck] = useState<ApplicationCheck | null>(null);
  const [retry, setRetry] = useState(0);

  // ========================================
  // VERIFY APPLICATION STATUS
  // ========================================

  useEffect(() => {
    if (!employeeId) {
      setCheck(null);
      return;
    }

    const currentEmployeeId = employeeId;
    let active = true;
    let generation = 0;

    const verify = async () => {
      const currentGeneration = ++generation;

      setCheck({
        employeeId: currentEmployeeId,
        status: "checking",
      });

      try {
        const jobIds = await getAppliedJobIds(currentEmployeeId);

        if (!active || currentGeneration !== generation) return;

        setCheck({
          employeeId: currentEmployeeId,
          status: "ready",
          jobIds,
        });
      } catch {
        if (!active || currentGeneration !== generation) return;

        setCheck({
          employeeId: currentEmployeeId,
          status: "error",
        });
      }
    };

    const handleFocus = () => {
      void verify();
    };

    void verify();
    window.addEventListener("focus", handleFocus);

    return () => {
      active = false;
      window.removeEventListener("focus", handleFocus);
    };
  }, [employeeId, retry]);

  const currentCheck =
    employeeId && check?.employeeId === employeeId ? check : null;

  const alreadyApplied =
    appliedInStore ||
    Boolean(currentCheck?.status === "ready" && currentCheck.jobIds.has(jobId));

  const applyUrl = `/jobs/${encodeURIComponent(jobId)}/apply`;

  // ========================================
  // CHECKING AUTHENTICATION
  // ========================================

  if (!isInitialized) {
    return (
      <button
        type="button"
        disabled
        className={`${BUTTON_CLASS} cursor-not-allowed bg-slate-100 text-slate-500`}
      >
        <Loader2 size={17} className="animate-spin" />
        Checking login...
      </button>
    );
  }

  // ========================================
  // ALREADY APPLIED
  // Includes rejected and withdrawn applications:
  // the current backend does not permit reapplication.
  // ========================================

  if (employeeId && alreadyApplied) {
    return (
      <div className="w-full space-y-2">
        <button
          type="button"
          disabled
          className={`${BUTTON_CLASS} cursor-not-allowed border border-emerald-200 bg-emerald-50 text-emerald-700`}
        >
          <CheckCircle2 size={18} />
          Already Applied
        </button>

        <p
          role="status"
          className="text-center text-xs leading-5 text-emerald-700"
        >
          You have already applied for this job.
        </p>
      </div>
    );
  }

  // ========================================
  // CLOSED APPLICATIONS
  // ========================================

  if (disabled || !jobId.trim()) {
    return (
      <button
        type="button"
        disabled
        className={`${BUTTON_CLASS} cursor-not-allowed bg-gray-100 text-gray-500`}
      >
        <XCircle size={17} />
        Applications Closed
      </button>
    );
  }

  // ========================================
  // GUEST USER
  // ========================================

  if (!isAuthenticated) {
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(applyUrl)}`}
        className={`${BUTTON_CLASS} bg-blue-600 text-white hover:bg-blue-700`}
      >
        Login to Apply
        <ArrowRight size={17} />
      </Link>
    );
  }

  // ========================================
  // CLIENT / ADMIN
  // ========================================

  if (!employeeId) {
    return (
      <button
        type="button"
        disabled
        className={`${BUTTON_CLASS} cursor-not-allowed bg-slate-100 text-slate-500`}
      >
        <LockKeyhole size={17} />
        Employee Account Required
      </button>
    );
  }

  // ========================================
  // VERIFYING APPLICATION
  // ========================================

  if (!currentCheck || currentCheck.status === "checking") {
    return (
      <button
        type="button"
        disabled
        className={`${BUTTON_CLASS} cursor-not-allowed bg-slate-100 text-slate-500`}
      >
        <Loader2 size={17} className="animate-spin" />
        Checking application...
      </button>
    );
  }

  // ========================================
  // API ERROR — DO NOT ALLOW UNVERIFIED APPLY
  // ========================================

  if (currentCheck.status === "error") {
    return (
      <div className="w-full space-y-2">
        <button
          type="button"
          onClick={() => {
            setCheck({ employeeId, status: "checking" });
            setRetry((previous) => previous + 1);
          }}
          className={`${BUTTON_CLASS} border border-red-200 bg-red-50 text-red-700 hover:bg-red-100`}
        >
          <RefreshCw size={17} />
          Retry Application Check
        </button>

        <p role="alert" className="text-center text-xs leading-5 text-red-600">
          Unable to verify your application status. Please retry.
        </p>
      </div>
    );
  }

  // ========================================
  // EMPLOYEE CAN APPLY
  // ========================================

  return (
    <Link
      href={applyUrl}
      className={`${BUTTON_CLASS} bg-blue-600 text-white hover:bg-blue-700`}
    >
      Apply Now
      <ArrowRight size={17} />
    </Link>
  );
}
