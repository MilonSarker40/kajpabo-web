"use client";

import {
  UserRound,
  BriefcaseBusiness,
  GraduationCap,
  FileText,
  ClipboardCheck,
  Check,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  APPLICATION_STEPS,
  TOTAL_APPLICATION_STEPS,
  normalizeApplicationStep,
  getApplicationProgress,
} from "@/modules/applications/application.constants";

import type { ApplicationStep } from "@/modules/applications/application.types";

// ==========================================
// PROPS
// ==========================================

interface ApplicationStepperProps {
  currentStep: number;

  className?: string;
}

// ==========================================
// STEP ICONS
// ==========================================

const STEP_ICONS: Record<ApplicationStep, LucideIcon> = {
  1: UserRound,

  2: BriefcaseBusiness,

  3: GraduationCap,

  4: FileText,

  5: ClipboardCheck,
};

// ==========================================
// APPLICATION STEPPER
// ==========================================

export default function ApplicationStepper({
  currentStep,

  className = "",
}: ApplicationStepperProps) {
  // ========================================
  // PROGRESS INFORMATION
  // ========================================

  const safeCurrentStep = normalizeApplicationStep(currentStep);

  const progress = getApplicationProgress(safeCurrentStep);

  const activeStep = APPLICATION_STEPS.find(
    (step) => step.id === safeCurrentStep,
  );

  const ActiveIcon = STEP_ICONS[safeCurrentStep];

  // ========================================
  // RENDER
  // ========================================

  return (
    <section
      className={[
        "mb-8 overflow-hidden rounded-2xl",
        "border border-slate-200 bg-white",
        "shadow-sm",
        className,
      ].join(" ")}
    >
      {/* ======================================
          PROGRESS HEADER
      ====================================== */}

      <div className="border-b border-slate-100 px-4 py-5 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          {/* PROGRESS TITLE */}

          <div>
            <h2 className="text-sm font-bold text-slate-900 sm:text-base">
              Application Progress
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Step {safeCurrentStep} of {TOTAL_APPLICATION_STEPS}
            </p>
          </div>

          {/* PROGRESS PERCENTAGE */}

          <div className="text-right">
            <p className="text-xl font-bold tracking-tight text-blue-600 sm:text-2xl">
              {progress}%
            </p>

            <p className="mt-0.5 text-xs text-slate-500">Form Progress</p>
          </div>
        </div>

        {/* PROGRESS BAR */}

        <div
          role="progressbar"
          aria-label="Application form progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
          className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"
        >
          <div
            style={{
              width: `${progress}%`,
            }}
            className="h-full rounded-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500 transition-all duration-500 ease-out"
          />
        </div>
      </div>

      {/* ======================================
          APPLICATION STEPS
      ====================================== */}

      <nav aria-label="Application steps" className="px-2 py-6 sm:px-6 sm:py-8">
        <ol className="grid grid-cols-5 items-start">
          {APPLICATION_STEPS.map((step, index) => {
            const Icon = STEP_ICONS[step.id];

            const isCompleted = safeCurrentStep > step.id;

            const isActive = safeCurrentStep === step.id;

            const isLastStep = index === APPLICATION_STEPS.length - 1;

            return (
              <li
                key={step.id}
                aria-current={isActive ? "step" : undefined}
                aria-label={`${step.title} — ${
                  isCompleted
                    ? "Completed"
                    : isActive
                      ? "Current step"
                      : "Pending"
                }`}
                className="relative flex min-w-0 flex-col items-center text-center"
              >
                {/* CONNECTING LINE */}

                {!isLastStep && (
                  <div
                    aria-hidden="true"
                    className={[
                      "absolute left-1/2 top-5",
                      "h-0.5 w-full",
                      "transition-colors duration-300",
                      "sm:top-6",
                      isCompleted ? "bg-emerald-500" : "bg-slate-200",
                    ].join(" ")}
                  />
                )}

                {/* ==================================
                      STEP ICON
                  ================================== */}

                <div
                  className={[
                    "relative z-10 flex",
                    "size-10 shrink-0",
                    "items-center justify-center",
                    "rounded-full border-2",
                    "transition-all duration-300",
                    "sm:size-12",
                    isActive
                      ? "border-blue-600 bg-blue-600 text-white shadow-lg shadow-blue-200 ring-4 ring-blue-50"
                      : isCompleted
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-slate-200 bg-white text-slate-400",
                  ].join(" ")}
                >
                  {isCompleted ? (
                    <Check size={21} strokeWidth={2.8} aria-hidden="true" />
                  ) : (
                    <Icon size={19} strokeWidth={2} aria-hidden="true" />
                  )}
                </div>

                {/* ==================================
                      STEP NUMBER
                  ================================== */}

                <span
                  aria-hidden="true"
                  className={[
                    "mt-3 text-[10px]",
                    "font-semibold uppercase",
                    "tracking-wide sm:text-xs",
                    isActive
                      ? "text-blue-600"
                      : isCompleted
                        ? "text-emerald-600"
                        : "text-slate-400",
                  ].join(" ")}
                >
                  Step {step.id}
                </span>

                {/* ==================================
                      STEP TITLE
                  ================================== */}

                <span
                  className={[
                    "mt-1 hidden max-w-[140px]",
                    "px-1 text-xs font-semibold",
                    "leading-5 sm:block",
                    "lg:text-sm",
                    isActive
                      ? "text-blue-700"
                      : isCompleted
                        ? "text-slate-800"
                        : "text-slate-500",
                  ].join(" ")}
                >
                  {step.shortTitle}
                </span>

                {/* ==================================
                      STEP STATUS
                  ================================== */}

                <span
                  className={[
                    "mt-1 hidden text-[10px]",
                    "font-medium md:block",
                    isActive
                      ? "text-blue-500"
                      : isCompleted
                        ? "text-emerald-600"
                        : "text-slate-400",
                  ].join(" ")}
                >
                  {isActive
                    ? "In Progress"
                    : isCompleted
                      ? "Completed"
                      : "Pending"}
                </span>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* ======================================
          ACTIVE STEP INFORMATION
      ====================================== */}

      {activeStep && (
        <div className="mx-4 mb-5 rounded-xl border border-blue-100 bg-blue-50/70 p-4 sm:mx-6 sm:mb-6 sm:p-5">
          <div className="flex items-start gap-3">
            {/* ACTIVE STEP ICON */}

            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-blue-600 sm:size-11">
              <ActiveIcon size={21} aria-hidden="true" />
            </div>

            {/* ACTIVE STEP DETAILS */}

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-blue-600">
                Step {safeCurrentStep} of {TOTAL_APPLICATION_STEPS}
              </p>

              <h3 className="mt-1 text-sm font-bold text-slate-900 sm:text-base">
                {activeStep.title}
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
                {activeStep.description}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
