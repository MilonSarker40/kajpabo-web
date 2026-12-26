"use client";

import {
  BriefcaseBusiness,
  GraduationCap,
  Wallet,
  ListChecks,
  ClipboardCheck,
  Check,
  LockKeyhole,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  JOB_POSTING_STEPS,
  TOTAL_JOB_POSTING_STEPS,
  REQUIRED_JOB_POSTING_STEPS,
  getJobPostingProgress,
  getNextJobPostingStep,
} from "@/modules/jobs/job.constants";

import type { JobPostingStep } from "@/modules/jobs/job.types";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobPostingStepperProps {
  currentStep: JobPostingStep;

  completedSteps: number;

  disabled?: boolean;

  editingExistingJob?: boolean;

  onStepChange?: (step: JobPostingStep) => void;
}

// ==========================================
// STEP ICONS
// ==========================================

const STEP_ICONS: Record<JobPostingStep, LucideIcon> = {
  1: BriefcaseBusiness,

  2: GraduationCap,

  3: Wallet,

  4: ListChecks,

  5: ClipboardCheck,
};

// ==========================================
// NORMALIZE COMPLETED STEPS
// ==========================================

function normalizeCompletedSteps(completedSteps: number): number {
  if (!Number.isFinite(completedSteps)) {
    return 0;
  }

  return Math.min(
    REQUIRED_JOB_POSTING_STEPS,
    Math.max(0, Math.floor(completedSteps)),
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function JobPostingStepper({
  currentStep,
  completedSteps,
  disabled = false,
  editingExistingJob = false,
  onStepChange,
}: JobPostingStepperProps) {
  // ========================================
  // PROGRESS INFORMATION
  // ========================================

  const safeCompletedSteps = normalizeCompletedSteps(completedSteps);

  const progress = getJobPostingProgress(safeCompletedSteps);

  const isReadyForReview = safeCompletedSteps >= REQUIRED_JOB_POSTING_STEPS;

  // Existing jobs can navigate between all
  // steps because changes are saved at review.

  const nextAvailableStep = editingExistingJob
    ? TOTAL_JOB_POSTING_STEPS
    : getNextJobPostingStep(safeCompletedSteps);

  const activeStep = JOB_POSTING_STEPS.find((step) => step.id === currentStep);

  const ActiveIcon = STEP_ICONS[currentStep] || BriefcaseBusiness;

  // ========================================
  // STEP NAVIGATION
  // ========================================

  function handleStepChange(step: JobPostingStep): void {
    if (
      disabled ||
      !onStepChange ||
      step === currentStep ||
      step > nextAvailableStep
    ) {
      return;
    }

    onStepChange(step);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      aria-label="Job posting progress"
      aria-busy={disabled}
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* ======================================
          PROGRESS HEADER
      ====================================== */}

      <div className="border-b border-slate-100 px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          {/* CURRENT STEP */}

          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              {editingExistingJob ? "Edit Job Information" : "Posting Progress"}
            </h2>

            <p className="mt-1 text-xs font-medium text-slate-500">
              Step {currentStep} of {TOTAL_JOB_POSTING_STEPS}
            </p>
          </div>

          {/* ==================================
              CREATE MODE PROGRESS
          ================================== */}

          {!editingExistingJob && (
            <div className="shrink-0 text-right">
              <p
                className={`text-2xl font-extrabold tracking-tight ${
                  isReadyForReview ? "text-emerald-600" : "text-indigo-600"
                }`}
              >
                {progress}%
              </p>

              <p className="mt-0.5 text-xs text-slate-500">
                {safeCompletedSteps} of {REQUIRED_JOB_POSTING_STEPS} steps saved
              </p>
            </div>
          )}

          {/* ==================================
              EDIT MODE LABEL
          ================================== */}

          {editingExistingJob && (
            <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
              Editing
            </span>
          )}
        </div>

        {/* ====================================
            PROGRESS BAR
        ==================================== */}

        {!editingExistingJob && (
          <div
            role="progressbar"
            aria-label="Job posting information saved"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={`${safeCompletedSteps} of ${REQUIRED_JOB_POSTING_STEPS} steps saved`}
            className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              style={{
                width: `${progress}%`,
              }}
              className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${
                isReadyForReview
                  ? "bg-emerald-500"
                  : "bg-gradient-to-r from-indigo-600 to-violet-500"
              }`}
            />
          </div>
        )}

        {/* EXISTING JOB SAVE INFORMATION */}

        {editingExistingJob && (
          <p className="mt-3 text-xs leading-5 text-slate-500">
            Changes are saved at the final review.
          </p>
        )}
      </div>

      {/* ======================================
          STEP NAVIGATION
      ====================================== */}

      <nav aria-label="Job posting steps" className="px-2 py-6 sm:px-6 sm:py-8">
        <ol className="grid grid-cols-5 items-start">
          {JOB_POSTING_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step.id];

            // ==============================
            // STEP STATE
            // ==============================

            const isActive = step.id === currentStep;

            const isCompleted =
              !editingExistingJob && step.id <= safeCompletedSteps;

            const isAvailable = step.id <= nextAvailableStep;

            const isLocked = !isAvailable && !isActive;

            const isClickable =
              Boolean(onStepChange) && !disabled && !isActive && isAvailable;

            const isLastStep = index === JOB_POSTING_STEPS.length - 1;

            // ==============================
            // STATUS LABEL
            // ==============================

            const statusLabel = isActive
              ? currentStep === 5
                ? "Review"
                : "In Progress"
              : isCompleted
                ? "Saved"
                : isLocked
                  ? "Locked"
                  : "Available";

            // ==============================
            // ICON STYLES
            // ==============================

            const iconStyles = isActive
              ? "border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-600/20 ring-4 ring-indigo-100"
              : isCompleted
                ? "border-emerald-500 bg-emerald-500 text-white"
                : isAvailable
                  ? "border-indigo-200 bg-indigo-50 text-indigo-500"
                  : "border-slate-200 bg-slate-50 text-slate-400";

            // ==============================
            // TITLE STYLES
            // ==============================

            const titleStyles = isActive
              ? "text-indigo-700"
              : isCompleted
                ? "text-slate-800"
                : isAvailable
                  ? "text-slate-600"
                  : "text-slate-400";

            // ==============================
            // STATUS STYLES
            // ==============================

            const statusStyles = isActive
              ? "text-indigo-600"
              : isCompleted
                ? "text-emerald-600"
                : "text-slate-400";

            // ==============================
            // ACCESSIBLE STEP LABEL
            // ==============================

            const stepLabel =
              `Step ${step.id}: ${step.title}, ` +
              (isActive
                ? "current step"
                : isCompleted
                  ? "saved"
                  : isLocked
                    ? "locked"
                    : "available");

            return (
              <li
                key={step.id}
                className="relative flex min-w-0 flex-col items-center"
              >
                {/* ==========================
                      CONNECTING LINE
                  ========================== */}

                {!isLastStep && (
                  <div
                    aria-hidden="true"
                    className={`absolute left-1/2 top-5 h-0.5 w-full transition-colors duration-300 sm:top-6 ${
                      isCompleted ? "bg-emerald-400" : "bg-slate-200"
                    }`}
                  />
                )}

                {/* ==========================
                      STEP BUTTON
                  ========================== */}

                <button
                  type="button"
                  onClick={() => handleStepChange(step.id)}
                  disabled={!isClickable}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={stepLabel}
                  title={
                    isLocked ? "Complete the previous steps first" : step.title
                  }
                  className={`relative z-10 flex w-full min-w-0 flex-col items-center rounded-xl px-0.5 text-center outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 sm:px-2 ${
                    isClickable
                      ? "cursor-pointer"
                      : isLocked || disabled
                        ? "cursor-not-allowed"
                        : "cursor-default"
                  }`}
                >
                  {/* ========================
                        STEP ICON
                    ======================== */}

                  <span
                    aria-hidden="true"
                    className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 sm:size-12 ${iconStyles} ${
                      isClickable ? "hover:scale-105" : ""
                    }`}
                  >
                    {isCompleted && !isActive ? (
                      <Check size={21} strokeWidth={2.8} />
                    ) : isLocked ? (
                      <LockKeyhole size={17} strokeWidth={1.8} />
                    ) : (
                      <Icon size={20} strokeWidth={2} />
                    )}
                  </span>

                  {/* ========================
                        STEP NUMBER
                    ======================== */}

                  <span
                    className={`mt-3 whitespace-nowrap text-[10px] font-semibold sm:text-xs ${statusStyles}`}
                  >
                    Step {step.id}
                  </span>

                  {/* ========================
                        STEP TITLE
                    ======================== */}

                  <span
                    className={`mt-1 hidden max-w-[150px] break-words text-xs font-semibold leading-5 sm:block lg:text-sm ${titleStyles}`}
                  >
                    {step.shortTitle}
                  </span>

                  {/* ========================
                        STEP STATUS
                    ======================== */}

                  <span
                    className={`mt-1 hidden text-[11px] font-medium md:block ${statusStyles}`}
                  >
                    {statusLabel}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* ======================================
          CURRENT STEP DETAILS
      ====================================== */}

      {activeStep && (
        <div className="mx-4 mb-5 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-blue-50/60 p-4 sm:mx-6 sm:mb-6 sm:p-5">
          <div className="flex items-start gap-3">
            {/* CURRENT STEP ICON */}

            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
              <ActiveIcon size={22} />
            </div>

            {/* CURRENT STEP INFORMATION */}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-indigo-600">
                Step {currentStep} of {TOTAL_JOB_POSTING_STEPS}
              </p>

              <h3 className="mt-1 break-words text-base font-bold text-slate-900">
                {activeStep.title}
              </h3>

              <p className="mt-1.5 text-xs leading-6 text-slate-600 sm:text-sm">
                {activeStep.description}
              </p>

              {/* FINAL REVIEW NOTICE */}

              {currentStep === 5 && isReadyForReview && !editingExistingJob && (
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <Check size={14} />
                  Ready for Submission
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
