"use client";

import { useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Save,
  Send,
  ShieldAlert,
} from "lucide-react";

import axios from "axios";
import { toast } from "sonner";

import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import { useAuthStore } from "@/modules/auth/auth.store";
import { useCompanyStore } from "@/modules/company/company.store";
import { useJobStore } from "@/modules/jobs/job.store";

import {
  createInitialJobFormData,
  getJobEmploymentTypes,
  getJobWorkMode,
  getNextJobPostingStep,
  isJobPostingComplete,
  JOB_STEP_SUCCESS_MESSAGES,
} from "@/modules/jobs/job.constants";

import type {
  Job,
  JobFormData,
  JobPostingStep,
  JobPostingDataStep,
  SaveJobPostingStepPayload,
  UpdateJobPayload,
} from "@/modules/jobs/job.types";

// ==========================================
// STEP COMPONENTS
// ==========================================

import {
  normalizeJobEducation,
  normalizeJobExperience,
} from "@/modules/jobs/job-qualifications";

import JobPostingStepper from "./JobPostingStepper";

import JobBasicInformation, {
  buildJobStep1Payload,
  validateJobBasicInformation,
} from "./JobBasicInformation";

import type { JobBasicInformationErrors } from "./JobBasicInformation";

import JobEducationExperience, {
  buildJobStep2Payload,
  validateJobEducationExperience,
} from "./JobEducationExperience";

import type { JobEducationExperienceErrors } from "./JobEducationExperience";

import JobSalaryDeadline, {
  buildJobStep3Payload,
  getJobDeadlineInputValue,
  validateJobSalaryDeadline,
} from "./JobSalaryDeadline";

import type { JobSalaryDeadlineErrors } from "./JobSalaryDeadline";

import JobRequirements, {
  buildJobStep4Payload,
  DEFAULT_REQUIREMENTS_INPUTS,
  validateJobRequirements,
} from "./JobRequirements";

import type {
  JobRequirementsErrors,
  JobRequirementsPendingInputs,
} from "./JobRequirements";

import JobReview from "./JobReview";

// ==========================================
// TYPES
// ==========================================

interface Props {
  initialJob?: Job;
  mode: "create" | "edit";
}

interface JobFormContentProps extends Props {
  clientId: string;
}

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

type EditStrategy = "draft" | "existing";

// ==========================================
// CONFIGURATION
// ==========================================

const JOBS_PAGE = "/dashboard/client/jobs";

const DATA_STEPS: JobPostingDataStep[] = [1, 2, 3, 4];

// ==========================================
// HELPERS
// ==========================================

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCategories(data: unknown): CategoryOption[] {
  const items = Array.isArray(data)
    ? data
    : isRecord(data) && Array.isArray(data.items)
      ? data.items
      : null;

  if (!items) {
    throw new Error("Invalid job category list received.");
  }

  return items.flatMap((item): CategoryOption[] => {
    if (
      !isRecord(item) ||
      item.isActive === false ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      typeof item.slug !== "string" ||
      !item.id.trim() ||
      !item.name.trim() ||
      !item.slug.trim()
    ) {
      return [];
    }

    return [
      {
        id: item.id,
        name: item.name,
        slug: item.slug,
      },
    ];
  });
}

// ==========================================
// CREATE FORM FROM SAVED JOB
// ==========================================

function createFormFromJob(job?: Job | null): JobFormData {
  if (!job) {
    return createInitialJobFormData();
  }

  return {
    ...createInitialJobFormData(),

    title: job.title ?? "",

    description: job.description ?? "",

    category: job.category?.slug ?? "",

    companyId: job.companyId ?? "",

    district: job.district ?? "",

    employmentType: job.employmentType ?? "FULL_TIME",

    employmentTypes: getJobEmploymentTypes(job),

    workMode: getJobWorkMode(job) ?? "",

    vacancies: job.vacancies ?? 1,

    education: normalizeJobEducation(job.education),

    experience: normalizeJobExperience(job.experience),

    salaryMin: job.salaryMin?.toString() ?? "",

    salaryMax: job.salaryMax?.toString() ?? "",

    applicationDeadline: getJobDeadlineInputValue(job.applicationDeadline),

    skills: [...(job.skills ?? [])],

    requirements: [...(job.requirements ?? [])],

    benefits: [...(job.benefits ?? [])],
  };
}

// ==========================================
// COMPARE SAVED QUALIFICATIONS
// ==========================================

function sameEntries(first: unknown[], second: unknown[]): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

// ==========================================
// REMEMBER CREATED DRAFT ID
// ==========================================

function rememberDraftId(id: string): void {
  const url = new URL(window.location.href);

  url.searchParams.set("draftId", id);

  window.history.replaceState(window.history.state, "", url.toString());
}

// ==========================================
// CURRENT CLIENT CHECK
// ==========================================

function isCurrentClient(clientId: string): boolean {
  const auth = useAuthStore.getState();

  return (
    auth.isAuthenticated &&
    auth.user?.role === "CLIENT" &&
    auth.user.id === clientId
  );
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function JobForm({ initialJob, mode }: Props) {
  const user = useAuthStore((state) => state.user);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const isInitialized = useAuthStore((state) => state.isInitialized);

  // ========================================
  // AUTH LOADING
  // ========================================

  if (!isInitialized) {
    return <FormLoading />;
  }

  // ========================================
  // CLIENT PERMISSION
  // ========================================

  if (!isAuthenticated || !user || user.role !== "CLIENT") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-100 bg-white p-8 text-center"
      >
        <ShieldAlert size={32} className="mx-auto text-red-500" />

        <h2 className="mt-4 text-lg font-bold text-slate-900">Access Denied</h2>

        <p className="mt-2 text-sm text-slate-500">
          Only Client accounts can create or edit jobs.
        </p>
      </div>
    );
  }

  // Reset local state when job or account changes.

  return (
    <JobFormContent
      key={`${user.id}:${mode}:${initialJob?.id ?? "new"}`}
      initialJob={initialJob}
      mode={mode}
      clientId={user.id}
    />
  );
}

// ==========================================
// JOB FORM CONTENT
// ==========================================

function JobFormContent({ initialJob, mode, clientId }: JobFormContentProps) {
  const router = useRouter();

  // ========================================
  // JOB STORE
  // ========================================

  const createJobPostingDraft = useJobStore(
    (state) => state.createJobPostingDraft,
  );

  const fetchJobPostingDraft = useJobStore(
    (state) => state.fetchJobPostingDraft,
  );

  const saveJobPostingStep = useJobStore((state) => state.saveJobPostingStep);

  const updateJob = useJobStore((state) => state.updateJob);

  const submitJob = useJobStore((state) => state.submitJob);

  const clearDraftJob = useJobStore((state) => state.clearDraftJob);

  const savingDraft = useJobStore((state) => state.savingDraft);

  const draftLoading = useJobStore((state) => state.draftLoading);

  const submitting = useJobStore((state) => state.submitting);

  // ========================================
  // COMPANY STORE
  // ========================================

  const companyList = useCompanyStore((state) => state.companies);

  const companiesLoading = useCompanyStore((state) => state.loading);

  const companiesError = useCompanyStore((state) => state.error);

  const fetchCompanies = useCompanyStore((state) => state.fetchCompanies);

  // ========================================
  // LOCAL FORM STATE
  // ========================================

  const [form, setForm] = useState<JobFormData>(() =>
    createFormFromJob(initialJob),
  );

  const [savedJob, setSavedJob] = useState<Job | null>(initialJob ?? null);

  const [jobId, setJobId] = useState<string | null>(initialJob?.id ?? null);

  const [currentStep, setCurrentStep] = useState<JobPostingStep>(1);

  const [completedSteps, setCompletedSteps] = useState(
    initialJob?.completedSteps ?? 0,
  );

  // Keep the editing strategy stable even
  // when updateJob changes the job status.

  const [strategy, setStrategy] = useState<EditStrategy>("draft");

  // ========================================
  // INITIALIZATION STATE
  // ========================================

  const [initializing, setInitializing] = useState(true);

  const [loadError, setLoadError] = useState("");

  const [restoreAttempt, setRestoreAttempt] = useState(0);

  // ========================================
  // OPTIONS STATE
  // ========================================

  const [categories, setCategories] = useState<CategoryOption[]>([]);

  const [categoriesLoading, setCategoriesLoading] = useState(true);

  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const [companiesReady, setCompaniesReady] = useState(false);

  const [companyRequestError, setCompanyRequestError] = useState<string | null>(
    null,
  );

  const [optionsAttempt, setOptionsAttempt] = useState(0);

  // ========================================
  // STEP VALIDATION ERRORS
  // ========================================

  const [basicErrors, setBasicErrors] = useState<JobBasicInformationErrors>({});

  const [qualificationErrors, setQualificationErrors] =
    useState<JobEducationExperienceErrors>({});

  const [salaryErrors, setSalaryErrors] = useState<JobSalaryDeadlineErrors>({});

  const [requirementErrors, setRequirementErrors] =
    useState<JobRequirementsErrors>({});

  // ========================================
  // PENDING REQUIREMENT INPUTS
  // ========================================

  const [requirementInputs, setRequirementInputs] =
    useState<JobRequirementsPendingInputs>(() => ({
      ...DEFAULT_REQUIREMENTS_INPUTS,
    }));

  // ========================================
  // WORKING STATE
  // ========================================

  const [dirty, setDirty] = useState(false);

  const [working, setWorking] = useState(false);

  const [submissionError, setSubmissionError] = useState<string | null>(null);

  // Prevent duplicate clicks before React
  // has rendered the updated loading state.

  const requestLock = useRef(false);

  // If PATCH succeeds and submission fails,
  // retry the submission without another PATCH.

  const updateAppliedRef = useRef(false);

  const initialJobRef = useRef(initialJob);

  useEffect(() => {
    initialJobRef.current = initialJob;
  }, [initialJob]);

  // ========================================
  // DERIVED STATE
  // ========================================

  const editingExistingJob = strategy === "existing";

  const busy =
    initializing || working || savingDraft || draftLoading || submitting;

  const hasPendingInputs = Object.values(requirementInputs).some((value) =>
    value.trim(),
  );

  const hasUnsavedChanges = dirty || hasPendingInputs;

  // ========================================
  // CLIENT COMPANY OPTIONS
  // ========================================

  const companies = companiesReady
    ? companyList.filter((company) => {
        if (
          "userId" in company &&
          typeof company.userId === "string" &&
          company.userId !== clientId
        ) {
          return false;
        }

        if (
          "clientId" in company &&
          typeof company.clientId === "string" &&
          company.clientId !== clientId
        ) {
          return false;
        }

        return true;
      })
    : [];

  // ========================================
  // LOAD COMPANIES
  // ========================================

  useEffect(() => {
    let active = true;

    setCompaniesReady(false);

    setCompanyRequestError(null);

    async function loadCompanies() {
      try {
        await fetchCompanies();

        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        const storeError = useCompanyStore.getState().error;

        if (storeError) {
          throw new Error(storeError);
        }

        setCompaniesReady(true);
      } catch (error) {
        if (!active) return;

        setCompanyRequestError(
          getErrorMessage(error, "Could not load your companies."),
        );
      }
    }

    void loadCompanies();

    return () => {
      active = false;
    };
  }, [clientId, fetchCompanies, optionsAttempt]);

  // ========================================
  // LOAD ACTIVE CATEGORIES
  // ========================================

  useEffect(() => {
    const controller = new AbortController();

    setCategoriesLoading(true);

    setCategoriesError(null);

    async function loadCategories() {
      try {
        const response = await apiClient.get(
          API_ENDPOINTS.JOB_CATEGORIES.ACTIVE,
          {
            signal: controller.signal,
          },
        );

        const data = parseCategories(response.data?.data);

        if (!controller.signal.aborted) {
          setCategories(data);
        }
      } catch (error) {
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }

        setCategoriesError(
          getErrorMessage(error, "Could not load job categories."),
        );
      } finally {
        if (!controller.signal.aborted) {
          setCategoriesLoading(false);
        }
      }
    }

    void loadCategories();

    return () => {
      controller.abort();
    };
  }, [optionsAttempt]);

  // ========================================
  // RESTORE EXISTING JOB OR DRAFT
  // ========================================

  useEffect(() => {
    let active = true;

    setInitializing(true);

    setLoadError("");

    setSubmissionError(null);

    updateAppliedRef.current = false;

    async function restore() {
      try {
        let job: Job | null = null;

        // EDIT MODE

        if (mode === "edit") {
          const original = initialJobRef.current;

          if (!original) {
            throw new Error("Job information not found.");
          }

          if (original.clientId !== clientId) {
            throw new Error("You do not have permission to edit this job.");
          }

          if (original.status === "DRAFT") {
            job = await fetchJobPostingDraft(original.id);
          } else if (
            original.status === "PUBLISHED" ||
            original.status === "REJECTED"
          ) {
            job = original;
          } else {
            throw new Error("This job cannot be edited in its current status.");
          }
        } else {
          // CREATE MODE WITH EXISTING DRAFT

          const draftId = new URLSearchParams(window.location.search).get(
            "draftId",
          );

          if (draftId?.trim()) {
            job = await fetchJobPostingDraft(draftId.trim());
          }
        }

        if (!active || !isCurrentClient(clientId)) {
          return;
        }

        // Verify restored ownership.

        if (job && job.clientId !== clientId) {
          throw new Error("You do not have permission to access this job.");
        }

        // Verify restored job status.

        if (job && mode === "create" && job.status !== "DRAFT") {
          throw new Error("This job is no longer a draft.");
        }

        if (job && !["DRAFT", "PUBLISHED", "REJECTED"].includes(job.status)) {
          throw new Error("This job cannot be edited in its current status.");
        }

        const nextStrategy: EditStrategy =
          mode === "edit" && job && job.status !== "DRAFT"
            ? "existing"
            : "draft";

        setStrategy(nextStrategy);

        setSavedJob(job);

        setJobId(job?.id ?? null);

        const restoredForm = createFormFromJob(job);

        setForm(restoredForm);

        setCompletedSteps(job?.completedSteps ?? 0);

        setCurrentStep(
          job?.status === "DRAFT" &&
            restoredForm.employmentTypes?.length &&
            restoredForm.workMode
            ? getNextJobPostingStep(job.completedSteps)
            : 1,
        );

        setRequirementInputs({
          ...DEFAULT_REQUIREMENTS_INPUTS,
        });

        setBasicErrors({});

        setQualificationErrors({});

        setSalaryErrors({});

        setRequirementErrors({});

        setDirty(false);
      } catch (error) {
        if (active) {
          setLoadError(
            getErrorMessage(error, "Unable to restore job information."),
          );
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    }

    void restore();

    return () => {
      active = false;
    };
  }, [mode, clientId, restoreAttempt, fetchJobPostingDraft]);

  // ========================================
  // UNSAVED CHANGE PROTECTION
  // ========================================

  useEffect(() => {
    if (!hasUnsavedChanges && !working) {
      return;
    }

    function warnBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();

      event.returnValue = "";
    }

    window.addEventListener("beforeunload", warnBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
    };
  }, [hasUnsavedChanges, working]);

  // ========================================
  // FORM CHANGE HANDLER
  // ========================================

  function handleFormChange(next: JobFormData): void {
    if (busy || requestLock.current) {
      return;
    }

    setForm(next);

    setDirty(true);

    setSubmissionError(null);

    updateAppliedRef.current = false;

    switch (currentStep) {
      case 1:
        setBasicErrors({});
        break;

      case 2:
        setQualificationErrors({});
        break;

      case 3:
        setSalaryErrors({});
        break;

      case 4:
        setRequirementErrors({});
        break;
    }
  }

  // ========================================
  // PENDING INPUT HANDLER
  // ========================================

  function handlePendingChange(next: JobRequirementsPendingInputs): void {
    if (busy || requestLock.current) {
      return;
    }

    setRequirementInputs(next);
    setRequirementErrors({});
  }

  // ========================================
  // VALIDATE CURRENT STEP
  // ========================================

  function validateStep(step: JobPostingDataStep): boolean {
    switch (step) {
      // STEP 1

      case 1: {
        const errors = validateJobBasicInformation(form);

        if (form.district.trim().length > 100) {
          errors.district = "District cannot exceed 100 characters.";
        }

        if (
          !companiesReady ||
          companiesLoading ||
          companiesError ||
          companyRequestError
        ) {
          errors.companyId = "Your companies must be loaded first.";
        } else if (
          !companies.some((company) => company.id === form.companyId)
        ) {
          errors.companyId = "Please select one of your companies.";
        }

        if (categoriesLoading || categoriesError) {
          errors.category = "Active job categories must be loaded first.";
        } else if (
          !categories.some((category) => category.slug === form.category)
        ) {
          errors.category = "Please select an active job category.";
        }

        setBasicErrors(errors);

        return Object.keys(errors).length === 0;
      }

      // STEP 2

      case 2: {
        const errors = validateJobEducationExperience(form);

        setQualificationErrors(errors);

        return Object.keys(errors).length === 0;
      }

      // STEP 3

      case 3: {
        const errors = validateJobSalaryDeadline(
          form,
          savedJob?.applicationDeadline,
        );

        setSalaryErrors(errors);

        return Object.keys(errors).length === 0;
      }

      // STEP 4

      case 4: {
        const errors = validateJobRequirements(form, requirementInputs);

        setRequirementErrors(errors);

        return Object.keys(errors).length === 0;
      }
    }
  }

  // ========================================
  // FINAL VALIDATION
  // ========================================

  function validateAll(): boolean {
    for (const step of DATA_STEPS) {
      if (!validateStep(step)) {
        moveToStep(step);

        toast.error("Please correct the highlighted fields.");

        return false;
      }
    }

    return true;
  }

  // ========================================
  // SALARY & DEADLINE PAYLOAD
  // ========================================

  function salaryPayload() {
    return buildJobStep3Payload(form, savedJob?.applicationDeadline);
  }

  // ========================================
  // BUILD STEP PAYLOAD
  // ========================================

  function stepPayload(step: JobPostingDataStep): SaveJobPostingStepPayload {
    switch (step) {
      case 1:
        return {
          step: 1,
          data: buildJobStep1Payload(form),
        };

      case 2:
        return {
          step: 2,
          data: buildJobStep2Payload(form),
        };

      case 3:
        return {
          step: 3,
          data: salaryPayload(),
        };

      case 4:
        return {
          step: 4,
          data: buildJobStep4Payload(form),
        };
    }
  }

  // ========================================
  // STEP NAVIGATION
  // ========================================

  function moveToStep(step: JobPostingStep): void {
    setCurrentStep(step);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function handleStepChange(step: JobPostingStep): void {
    if (busy || requestLock.current || step === currentStep) {
      return;
    }

    if (!editingExistingJob && hasUnsavedChanges) {
      toast.info("Save the current step before moving to another step.");

      return;
    }

    const availableStep = editingExistingJob
      ? 5
      : getNextJobPostingStep(completedSteps);

    if (step > availableStep) {
      toast.info("Complete the previous steps first.");

      return;
    }

    setSubmissionError(null);

    moveToStep(step);
  }

  function handlePrevious(): void {
    if (currentStep === 1) {
      return;
    }

    const previousStep = getNextJobPostingStep(currentStep - 2);

    handleStepChange(previousStep);
  }

  // ========================================
  // SAVE & CONTINUE
  // ========================================

  async function handleContinue(exitAfterSave = false): Promise<void> {
    if (busy || requestLock.current || currentStep === 5) {
      return;
    }

    if (!isCurrentClient(clientId)) {
      toast.error("Please sign in to your Client account.");

      return;
    }

    const step: JobPostingDataStep = currentStep;

    if (!validateStep(step)) {
      toast.error("Please correct the highlighted fields.");

      return;
    }

    // Existing published/rejected jobs
    // save their changes at final review.

    if (editingExistingJob) {
      moveToStep(getNextJobPostingStep(step));

      return;
    }

    requestLock.current = true;

    setWorking(true);

    setSubmissionError(null);

    try {
      let job: Job | null = savedJob;

      let createdNewDraft = false;

      // STEP 1: CREATE DRAFT
      if (!jobId) {
        if (step !== 1) {
          throw new Error("Complete basic information first.");
        }

        job = await createJobPostingDraft(buildJobStep1Payload(form));

        createdNewDraft = true;
      }

      // SAVE EXISTING DRAFT STEP
      else {
        job = await saveJobPostingStep(jobId, stepPayload(step));
      }

      if (!job?.id) {
        throw new Error("The saved job could not be loaded.");
      }

      if (!isCurrentClient(clientId)) {
        return;
      }

      if (job.clientId !== clientId) {
        throw new Error("Invalid job ownership.");
      }

      // Store the ID immediately after success.

      setSavedJob(job);

      setJobId(job.id);

      setCompletedSteps(job.completedSteps);

      setDirty(false);

      // Remember draft only after creation.

      if (createdNewDraft && mode === "create") {
        try {
          rememberDraftId(job.id);
        } catch {
          toast.info("Draft saved. You can resume it from My Jobs.");
        }
      }

      // Save and exit.

      if (exitAfterSave) {
        toast.success("Job draft saved successfully.");

        clearDraftJob();

        router.push(JOBS_PAGE);

        return;
      }

      // Verify saved progress.

      if (job.completedSteps < step) {
        toast.info("Draft saved, but the step is not marked complete.");

        return;
      }

      toast.success(JOB_STEP_SUCCESS_MESSAGES[step]);

      moveToStep(getNextJobPostingStep(step));
    } catch (error) {
      const message = getErrorMessage(error, "Unable to save this step.");

      setSubmissionError(message);

      toast.error(message);
    } finally {
      requestLock.current = false;

      setWorking(false);
    }
  }

  // ========================================
  // EXISTING JOB UPDATE PAYLOAD
  // ========================================

  function buildExistingUpdate(): UpdateJobPayload {
    const qualificationPayload = buildJobStep2Payload(form);

    const preserveEducation = sameEntries(
      qualificationPayload.education,
      normalizeJobEducation(savedJob?.education),
    );

    const preserveExperience = sameEntries(
      qualificationPayload.experience,
      normalizeJobExperience(savedJob?.experience),
    );

    return {
      ...buildJobStep1Payload(form),

      ...(!preserveEducation
        ? {
            education: qualificationPayload.education,
          }
        : {}),

      ...(!preserveExperience
        ? {
            experience: qualificationPayload.experience,
          }
        : {}),

      ...salaryPayload(),

      ...buildJobStep4Payload(form),
    };
  }

  // ========================================
  // FINAL SUBMISSION
  // ========================================

  async function handleFinalSubmit(submitForReview = true): Promise<void> {
    if (busy || requestLock.current || currentStep !== 5) {
      return;
    }

    if (!isCurrentClient(clientId)) {
      toast.error("Please sign in to your Client account.");

      return;
    }

    if (!jobId || !savedJob) {
      toast.error("Job draft not found.");

      return;
    }

    if (savedJob.clientId !== clientId) {
      toast.error("You do not have permission to submit this job.");

      return;
    }

    // All four data steps must be saved.

    if (!editingExistingJob && !isJobPostingComplete(completedSteps)) {
      toast.error("Please complete all four steps first.");

      moveToStep(getNextJobPostingStep(completedSteps));

      return;
    }

    // Never submit unsaved draft information.

    if (!editingExistingJob && hasUnsavedChanges) {
      toast.error("Please save your changes before submitting.");

      return;
    }

    if (!validateAll()) {
      return;
    }

    requestLock.current = true;

    setWorking(true);

    setSubmissionError(null);

    try {
      let result: Job = savedJob;

      // ====================================
      // EXISTING JOB UPDATE
      // ====================================

      if (editingExistingJob) {
        // Skip repeated PATCH if the previous
        // update succeeded but submit failed.

        if (!updateAppliedRef.current) {
          result = await updateJob(jobId, buildExistingUpdate());

          if (!isCurrentClient(clientId)) {
            return;
          }

          updateAppliedRef.current = true;

          setSavedJob(result);

          setCompletedSteps(result.completedSteps);

          setDirty(false);
        }

        // Some existing jobs may need an
        // explicit submission after update.

        if (
          submitForReview &&
          (result.status === "DRAFT" || result.status === "REJECTED")
        ) {
          result = await submitJob(result.id);
        }
      } else {
        // ==================================
        // SUBMIT SAVED DRAFT
        // ==================================

        result = await submitJob(jobId);
      }

      if (!isCurrentClient(clientId)) {
        return;
      }

      setSavedJob(result);

      setCompletedSteps(result.completedSteps);

      setDirty(false);

      // ====================================
      // SUCCESS MESSAGE
      // ====================================

      if (result.status === "PENDING") {
        toast.success("Job submitted successfully!", {
          description: "Your job is waiting for admin approval.",
        });
      } else if (submitForReview && result.status === "PUBLISHED") {
        toast.success("Job is published.");
      } else if (!submitForReview) {
        toast.success("Job updated successfully.");
      } else {
        toast.info(`Job saved. Current status: ${result.status}`);
      }

      // ====================================
      // CLEANUP & REDIRECT
      // ====================================

      clearDraftJob();

      router.push(JOBS_PAGE);
    } catch (error) {
      const message = getErrorMessage(error, "Unable to submit this job.");

      const partialUpdate = editingExistingJob && updateAppliedRef.current;

      setSubmissionError(
        partialUpdate
          ? `Your changes were saved, but submission failed. ${message}`
          : message,
      );

      toast.error(message);
    } finally {
      requestLock.current = false;

      setWorking(false);
    }
  }

  // ========================================
  // EXIT FORM
  // ========================================

  function handleExit(): void {
    if (busy || requestLock.current) {
      return;
    }

    if (
      hasUnsavedChanges &&
      !window.confirm("Leave without saving your current changes?")
    ) {
      return;
    }

    setDirty(false);

    clearDraftJob();

    router.push(JOBS_PAGE);
  }

  // ========================================
  // LOADING STATE
  // ========================================

  if (initializing) {
    return <FormLoading />;
  }

  // ========================================
  // RESTORE ERROR
  // ========================================

  if (loadError) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-white p-6"
      >
        <AlertCircle size={28} className="text-red-600" />

        <h2 className="mt-3 font-bold text-slate-900">Unable to Load Job</h2>

        <p className="mt-2 break-words text-sm leading-6 text-red-700">
          {loadError}
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setRestoreAttempt((attempt) => attempt + 1)}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>

          <button
            type="button"
            onClick={handleExit}
            disabled={busy}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Back to My Jobs
          </button>
        </div>
      </div>
    );
  }

  // ========================================
  // SELECTED OPTIONS
  // ========================================

  const selectedCompany = companies.find(
    (company) => company.id === form.companyId,
  );

  const selectedCategory = categories.find(
    (category) => category.slug === form.category,
  );

  const optionsFailed = Boolean(
    companiesError || companyRequestError || categoriesError,
  );

  // ========================================
  // MAIN FORM
  // ========================================

  return (
    <form
      noValidate
      onSubmit={(event) => event.preventDefault()}
      aria-busy={busy}
      className="min-w-0 space-y-6"
    >
      {/* ======================================
          JOB POSTING STEPPER
      ====================================== */}

      <JobPostingStepper
        currentStep={currentStep}
        completedSteps={completedSteps}
        editingExistingJob={editingExistingJob}
        disabled={busy}
        onStepChange={handleStepChange}
      />

      {/* ======================================
          EXISTING JOB NOTICE
      ====================================== */}

      {editingExistingJob && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          <p className="font-semibold">Editing Existing Job</p>

          <p className="mt-1">
            Changes are saved at the final review. Editing a published job may
            require admin approval again.
          </p>
        </div>
      )}

      {/* ======================================
          DRAFT SAVED STATUS
      ====================================== */}

      {!editingExistingJob && jobId && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
            hasUnsavedChanges
              ? "border-amber-200 bg-amber-50 text-amber-800"
              : "border-emerald-100 bg-emerald-50 text-emerald-800"
          }`}
        >
          {hasUnsavedChanges ? (
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
          ) : (
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          )}

          <span>
            {hasUnsavedChanges
              ? "You have unsaved changes."
              : "Your draft is saved. You can continue later from My Jobs."}
          </span>
        </div>
      )}

      {/* ======================================
          OPTIONS ERROR
      ====================================== */}

      {(currentStep === 1 || currentStep === 5) && optionsFailed && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>Company or category options could not be loaded.</span>

          <button
            type="button"
            disabled={busy}
            onClick={() => setOptionsAttempt((attempt) => attempt + 1)}
            className="rounded-lg bg-white px-4 py-2 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
          >
            Retry
          </button>
        </div>
      )}

      {/* ======================================
          STEP 1: BASIC INFORMATION
      ====================================== */}

      {currentStep === 1 && (
        <>
          <JobBasicInformation
            value={form}
            onChange={handleFormChange}
            companies={companies}
            categories={categories}
            companiesLoading={
              companiesLoading ||
              (!companiesReady && !companyRequestError && !companiesError)
            }
            categoriesLoading={categoriesLoading}
            companiesError={companyRequestError || companiesError}
            categoriesError={categoriesError}
            onReloadOptions={() => setOptionsAttempt((attempt) => attempt + 1)}
            errors={basicErrors}
            disabled={busy}
          />

          {/* SELECTED COMPANY */}

          {selectedCompany && (
            <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-indigo-600">
                <Building2 size={23} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-indigo-700">
                  Selected Company
                </p>

                <p className="mt-1 break-words font-bold text-slate-900">
                  {selectedCompany.name}
                </p>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {selectedCompany.industry || "Industry not specified"}

                  {selectedCompany.district
                    ? ` · ${selectedCompany.district}`
                    : ""}
                </p>
              </div>

              <CheckCircle2 size={20} className="shrink-0 text-emerald-600" />
            </div>
          )}
        </>
      )}

      {/* ======================================
          STEP 2: EDUCATION & EXPERIENCE
      ====================================== */}

      {currentStep === 2 && (
        <JobEducationExperience
          value={form}
          onChange={handleFormChange}
          errors={qualificationErrors}
          disabled={busy}
        />
      )}

      {/* ======================================
          STEP 3: SALARY & DEADLINE
      ====================================== */}

      {currentStep === 3 && (
        <JobSalaryDeadline
          value={form}
          onChange={handleFormChange}
          savedDeadline={savedJob?.applicationDeadline}
          errors={salaryErrors}
          disabled={busy}
        />
      )}

      {/* ======================================
          STEP 4: REQUIREMENTS
      ====================================== */}

      {currentStep === 4 && (
        <JobRequirements
          value={form}
          onChange={handleFormChange}
          pendingInputs={requirementInputs}
          onPendingInputsChange={handlePendingChange}
          errors={requirementErrors}
          disabled={busy}
        />
      )}

      {/* ======================================
          STEP 5: FINAL REVIEW
      ====================================== */}

      {currentStep === 5 && (
        <JobReview
          value={form}
          companyName={
            selectedCompany?.name ||
            (form.companyId === savedJob?.companyId
              ? savedJob?.company?.name
              : undefined)
          }
          categoryName={
            selectedCategory?.name ||
            (form.category === savedJob?.category?.slug
              ? savedJob?.category?.name
              : undefined)
          }
          completedSteps={completedSteps}
          jobStatus={savedJob?.status ?? "DRAFT"}
          editingExistingJob={editingExistingJob}
          hasUnsavedChanges={hasUnsavedChanges}
          savedDeadline={savedJob?.applicationDeadline}
          salaryCurrency={savedJob?.salaryCurrency || "BDT"}
          onEditStep={handleStepChange}
          submitting={submitting || working}
          disabled={busy}
        />
      )}

      {/* ======================================
          SUBMISSION ERROR
      ====================================== */}

      {submissionError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-600" />

          <p className="break-words text-sm leading-6 text-red-700">
            {submissionError}
          </p>
        </div>
      )}

      {/* ======================================
          FORM FOOTER
      ====================================== */}

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          {/* LEFT ACTIONS */}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={currentStep === 1 ? handleExit : handlePrevious}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ArrowLeft size={17} />

              {currentStep === 1 ? "Back to My Jobs" : "Previous"}
            </button>

            {currentStep !== 1 && (
              <button
                type="button"
                onClick={handleExit}
                disabled={busy}
                className="rounded-xl px-3 py-3 text-sm font-medium text-slate-500 hover:text-slate-900 disabled:opacity-50"
              >
                Exit
              </button>
            )}
          </div>

          {/* RIGHT ACTIONS */}

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {/* SAVE & EXIT */}

            {!editingExistingJob && currentStep < 5 && (
              <button
                type="button"
                onClick={() => void handleContinue(true)}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                <Save size={17} />
                Save & Exit
              </button>
            )}

            {/* KEEP AS DRAFT */}

            {!editingExistingJob && currentStep === 5 && (
              <button
                type="button"
                onClick={handleExit}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                <Save size={17} />
                Keep as Draft
              </button>
            )}

            {/* SAVE EXISTING JOB */}

            {editingExistingJob && currentStep === 5 && (
              <button
                type="button"
                onClick={() => void handleFinalSubmit(false)}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 px-4 py-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
              >
                <Save size={17} />
                Save Changes
              </button>
            )}

            {/* SAVE & CONTINUE */}

            {currentStep < 5 ? (
              <button
                type="button"
                onClick={() => void handleContinue()}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy && <Loader2 size={17} className="animate-spin" />}

                {busy
                  ? "Saving..."
                  : editingExistingJob
                    ? "Continue"
                    : "Save & Continue"}

                {!busy && <ArrowRight size={17} />}
              </button>
            ) : (
              /* FINAL SUBMIT */

              <button
                type="button"
                onClick={() => void handleFinalSubmit()}
                disabled={
                  busy ||
                  (!editingExistingJob &&
                    (!isJobPostingComplete(completedSteps) ||
                      hasUnsavedChanges))
                }
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <Send size={17} />
                )}

                {busy ? "Submitting..." : "Submit for Admin Review"}
              </button>
            )}
          </div>
        </div>

        {/* FOOTER STATUS */}

        <p
          role="status"
          className={`mt-3 text-center text-xs lg:text-right ${
            hasUnsavedChanges ? "text-amber-600" : "text-slate-500"
          }`}
        >
          {hasUnsavedChanges
            ? "You have unsaved changes."
            : editingExistingJob
              ? "Changes are saved at the final review."
              : "Each completed step is saved to your draft."}
        </p>
      </div>
    </form>
  );
}

// ==========================================
// FORM LOADING COMPONENT
// ==========================================

function FormLoading() {
  return (
    <div
      role="status"
      className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8"
    >
      <Loader2 size={34} className="animate-spin text-indigo-600" />
      <p className="mt-4 text-sm font-medium text-slate-500">
        Loading job information...
      </p>
    </div>
  );
}
