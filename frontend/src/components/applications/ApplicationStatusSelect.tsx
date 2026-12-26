"use client";

import { useId, useRef, useState, type ChangeEvent } from "react";
import { ChevronDown, Loader2, LockKeyhole } from "lucide-react";

import type {
  ApplicationStatus,
  UpdatableApplicationStatus,
} from "@/modules/applications/application.types";

import {
  formatApplicationStatus,
  getAvailableApplicationStatuses,
  isTerminalApplicationStatus,
  canUpdateApplicationStatus,
} from "@/modules/applications/application.constants";

// ==========================================
// PROPS
// ==========================================

interface ApplicationStatusSelectProps {
  currentStatus: ApplicationStatus;

  onChange: (status: UpdatableApplicationStatus) => void | Promise<void>;

  loading?: boolean;

  disabled?: boolean;

  className?: string;
}

// ==========================================
// APPLICATION STATUS SELECT
// ==========================================

export default function ApplicationStatusSelect({
  currentStatus,

  onChange,

  loading = false,

  disabled = false,

  className = "",
}: ApplicationStatusSelectProps) {
  // ========================================
  // COMPONENT STATE
  // ========================================

  const selectId = useId();

  const requestRef = useRef(false);

  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState<string | null>(null);

  // ========================================
  // STATUS INFORMATION
  // ========================================

  const isTerminal = isTerminalApplicationStatus(currentStatus);

  const availableStatuses = getAvailableApplicationStatuses(currentStatus);

  const isLoading = loading || updating;

  const isDisabled =
    disabled || isLoading || isTerminal || availableStatuses.length === 0;

  // ========================================
  // STATUS CHANGE HANDLER
  // ========================================

  async function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    if (isDisabled || requestRef.current) {
      return;
    }

    const selectedStatus = availableStatuses.find(
      (status) => status === event.target.value,
    );

    if (!selectedStatus) {
      return;
    }

    if (!canUpdateApplicationStatus(currentStatus, selectedStatus)) {
      setError("This status change is not allowed.");

      return;
    }

    requestRef.current = true;

    setUpdating(true);

    setError(null);

    try {
      await onChange(selectedStatus);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to update application status.",
      );
    } finally {
      requestRef.current = false;

      setUpdating(false);
    }
  }

  // ========================================
  // TERMINAL STATUS
  // ========================================

  if (isTerminal) {
    return (
      <div
        className={[
          "inline-flex min-h-10 items-center gap-2",
          "rounded-lg border border-slate-200",
          "bg-slate-50 px-3 py-2",
          "text-xs font-medium text-slate-500",
          className,
        ].join(" ")}
        title="This application has reached a final status."
      >
        <LockKeyhole size={14} className="shrink-0" aria-hidden="true" />

        <span>{formatApplicationStatus(currentStatus)}</span>

        <span className="text-slate-400">(Final)</span>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className={["w-full min-w-0 sm:w-[190px]", className].join(" ")}>
      {/* STATUS SELECT */}

      <div className="relative">
        <select
          id={selectId}
          value=""
          onChange={handleChange}
          disabled={isDisabled}
          aria-label="Change application status"
          aria-busy={isLoading}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={[
            "h-10 w-full appearance-none",
            "rounded-lg border bg-white",
            "pl-3 pr-10 text-xs font-semibold",
            "text-slate-700 outline-none",
            "transition-all duration-200",
            "focus:border-blue-500",
            "focus:ring-4 focus:ring-blue-500/10",
            "disabled:cursor-not-allowed",
            "disabled:bg-slate-50",
            "disabled:text-slate-400",
            error ? "border-red-300" : "border-slate-200",
          ].join(" ")}
        >
          {/* DEFAULT OPTION */}

          <option value="" disabled>
            {isLoading ? "Updating status..." : "Change status"}
          </option>

          {/* AVAILABLE STATUS OPTIONS */}

          {availableStatuses.map((status) => (
            <option key={status} value={status}>
              {formatApplicationStatus(status)}
            </option>
          ))}
        </select>

        {/* LOADING / DROPDOWN ICON */}

        <div
          className="pointer-events-none absolute inset-y-0 right-3 flex items-center"
          aria-hidden="true"
        >
          {isLoading ? (
            <Loader2 size={15} className="animate-spin text-blue-600" />
          ) : (
            <ChevronDown size={15} className="text-slate-400" />
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <p
          id={`${selectId}-error`}
          role="alert"
          className="mt-1.5 text-xs leading-5 text-red-600"
        >
          {error}
        </p>
      )}
    </div>
  );
}
