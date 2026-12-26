import { create } from "zustand";
import axios from "axios";

import jobApi from "./job.api";

import type {
  Job,
  CreateJobPayload,
  UpdateJobPayload,
  JobSearchParams,
  JobListResponse,
  CreateJobPostingDraftPayload,
  SaveJobPostingStepPayload,
  JobApiErrorResponse,
} from "./job.types";

// ==========================================
// JOB STORE DATA
// ==========================================

interface JobStoreData {
  // ========================================
  // PUBLIC JOBS
  // ========================================

  jobs: Job[];

  pagination: JobListResponse["pagination"] | null;

  jobsLoading: boolean;

  jobsError: string | null;

  // ========================================
  // CLIENT JOBS
  // ========================================

  myJobs: Job[];

  myJobsLoading: boolean;

  myJobsError: string | null;

  // ========================================
  // SELECTED JOB
  // ========================================

  selectedJob: Job | null;

  selectedJobLoading: boolean;

  selectedJobError: string | null;

  // ========================================
  // JOB POSTING DRAFT
  // ========================================

  draftJob: Job | null;

  draftLoading: boolean;

  savingDraft: boolean;

  draftError: string | null;

  // ========================================
  // MUTATION STATE
  // ========================================

  submitting: boolean;

  mutationError: string | null;

  // ========================================
  // LEGACY COMPATIBILITY
  // ========================================

  loading: boolean;

  error: string | null;
}

// ==========================================
// JOB STORE ACTIONS
// ==========================================

interface JobStoreActions {
  // ========================================
  // PUBLIC JOB ACTIONS
  // ========================================

  fetchJobs: (params?: JobSearchParams) => Promise<void>;

  fetchJob: (id: string) => Promise<void>;

  // ========================================
  // CLIENT JOB ACTIONS
  // ========================================

  fetchMyJobs: () => Promise<void>;

  createJob: (payload: CreateJobPayload) => Promise<Job>;

  updateJob: (id: string, payload: UpdateJobPayload) => Promise<Job>;

  // ========================================
  // MULTI-STEP JOB POSTING ACTIONS
  // ========================================

  createJobPostingDraft: (
    payload: CreateJobPostingDraftPayload,
  ) => Promise<Job>;

  fetchJobPostingDraft: (id: string) => Promise<Job>;

  saveJobPostingStep: (
    id: string,
    payload: SaveJobPostingStepPayload,
  ) => Promise<Job>;

  // ========================================
  // JOB STATUS ACTIONS
  // ========================================

  submitJob: (id: string) => Promise<Job>;

  closeJob: (id: string) => Promise<Job>;

  // ========================================
  // REQUEST CANCELLATION
  // ========================================

  cancelFetchJobs: () => void;

  cancelFetchMyJobs: () => void;

  // ========================================
  // RESET ACTIONS
  // ========================================

  clearSelectedJob: () => void;

  clearDraftJob: () => void;

  clearError: () => void;

  resetPrivateState: () => void;

  resetStore: () => void;
}

// ==========================================
// COMPLETE JOB STORE INTERFACE
// ==========================================

export interface JobState extends JobStoreData, JobStoreActions {}

// ==========================================
// READ REQUEST TYPES
// ==========================================

type ReadRequestType = "jobs" | "myJobs" | "selectedJob" | "draftJob";

// ==========================================
// READ REQUEST STATE CONFIGURATION
// ==========================================

const READ_STATE = {
  jobs: {
    loadingKey: "jobsLoading",
    errorKey: "jobsError",
  },

  myJobs: {
    loadingKey: "myJobsLoading",
    errorKey: "myJobsError",
  },

  selectedJob: {
    loadingKey: "selectedJobLoading",
    errorKey: "selectedJobError",
  },

  draftJob: {
    loadingKey: "draftLoading",
    errorKey: "draftError",
  },
} as const;

// ==========================================
// MUTATION TYPES
// ==========================================

type MutationType =
  | "CREATE"
  | "UPDATE"
  | "CREATE_DRAFT"
  | "SAVE_DRAFT"
  | "SUBMIT"
  | "CLOSE";

// ==========================================
// CREATE INITIAL STATE
// ==========================================

function createInitialState(): JobStoreData {
  return {
    // PUBLIC JOBS

    jobs: [],

    pagination: null,

    jobsLoading: false,

    jobsError: null,

    // CLIENT JOBS

    myJobs: [],

    myJobsLoading: false,

    myJobsError: null,

    // SELECTED JOB

    selectedJob: null,

    selectedJobLoading: false,

    selectedJobError: null,

    // DRAFT JOB

    draftJob: null,

    draftLoading: false,

    savingDraft: false,

    draftError: null,

    // MUTATIONS

    submitting: false,

    mutationError: null,

    // LEGACY STATE

    loading: false,

    error: null,
  };
}

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<JobApiErrorResponse>(error)) {
    const data = error.response?.data;

    // ======================================
    // ZOD FIELD ERRORS
    // ======================================

    const fieldErrors = data?.errors?.fieldErrors;

    if (fieldErrors && typeof fieldErrors === "object") {
      const messages = Object.entries(fieldErrors)
        .map(([field, messages]) => {
          const messageList = Array.isArray(messages)
            ? messages
                .filter(
                  (message) => typeof message === "string" && message.trim(),
                )
                .join(", ")
            : typeof messages === "string"
              ? messages.trim()
              : "";

          return messageList ? `${field}: ${messageList}` : "";
        })
        .filter(Boolean)
        .join(" | ");

      if (messages) {
        return messages;
      }
    }

    // ======================================
    // ZOD VALIDATION ISSUES
    // ======================================

    const issues = data?.errors?.issues;

    if (Array.isArray(issues)) {
      const messages = issues
        .filter((issue) => issue && typeof issue.message === "string")
        .map((issue) => {
          const field = Array.isArray(issue.path) ? issue.path.join(".") : "";

          return `${field || "Validation"}: ${issue.message}`;
        })
        .filter(Boolean)
        .join(" | ");

      if (messages) {
        return messages;
      }
    }

    // ======================================
    // FORM VALIDATION ERRORS
    // ======================================

    const formErrors = data?.errors?.formErrors;

    if (Array.isArray(formErrors)) {
      const messages = formErrors
        .filter((message) => typeof message === "string" && message.trim())
        .join(" | ");

      if (messages) {
        return messages;
      }
    }

    // ======================================
    // BACKEND ERROR MESSAGE
    // ======================================

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }

    return error.message || "Something went wrong. Please try again.";
  }

  // ========================================
  // STANDARD JAVASCRIPT ERROR
  // ========================================

  if (error instanceof Error) {
    return error.message || "Something went wrong.";
  }

  return "Something went wrong. Please try again.";
}

// ==========================================
// CHECK REQUEST CANCELLATION
// ==========================================

function isCancelledRequest(error: unknown): boolean {
  return (
    axios.isCancel(error) ||
    (axios.isAxiosError(error) && error.code === "ERR_CANCELED")
  );
}

// ==========================================
// CREATE CANCELLATION ERROR
// ==========================================

function createCancellationError() {
  return new axios.CanceledError("The job request was cancelled.");
}

// ==========================================
// JOB LIST HELPER
// ==========================================

function upsertJob(items: Job[], job: Job): Job[] {
  const exists = items.some((item) => item.id === job.id);

  if (exists) {
    return items.map((item) => (item.id === job.id ? job : item));
  }

  return [job, ...items];
}

// ==========================================
// GET SAFE JOB TIMESTAMP
// ==========================================

function getJobTimestamp(job: Job): number {
  const timestamp = new Date(job.createdAt).getTime();

  return Number.isFinite(timestamp) ? timestamp : 0;
}

// ==========================================
// SORT JOBS
// ==========================================

function sortJobs(items: Job[]): Job[] {
  return [...items].sort(
    (a, b) =>
      getJobTimestamp(b) - getJobTimestamp(a) || a.id.localeCompare(b.id),
  );
}

// ==========================================
// SYNCHRONIZE JOB STATE
// ==========================================

function synchronizeJob(state: JobState, job: Job): Partial<JobStoreData> {
  const isDraftEditable = job.status === "DRAFT" || job.status === "REJECTED";

  return {
    // ======================================
    // UPDATE MY JOBS
    // ======================================

    myJobs: sortJobs(upsertJob(state.myJobs, job)),

    // ======================================
    // UPDATE PUBLIC JOB CACHE
    // ======================================

    jobs:
      job.status === "PUBLISHED"
        ? state.jobs.map((item) => (item.id === job.id ? job : item))
        : state.jobs.filter((item) => item.id !== job.id),

    // ======================================
    // UPDATE SELECTED JOB
    // ======================================

    selectedJob: state.selectedJob?.id === job.id ? job : state.selectedJob,

    // ======================================
    // UPDATE ACTIVE JOB DRAFT
    // ======================================

    draftJob:
      state.draftJob?.id === job.id
        ? isDraftEditable
          ? job
          : null
        : state.draftJob,
  };
}

// ==========================================
// MUTATION OPTIONS
// ==========================================

interface MutationOptions {
  type: MutationType;

  request: () => Promise<Job>;

  jobId?: string;
}

// ==========================================
// ZUSTAND JOB STORE
// ==========================================

export const useJobStore = create<JobState>((set, get) => {
  // ======================================
  // ACTIVE READ REQUEST CONTROLLERS
  // ======================================

  const controllers: Record<ReadRequestType, AbortController | null> = {
    jobs: null,

    myJobs: null,

    selectedJob: null,

    draftJob: null,
  };

  // ======================================
  // INTERNAL REQUEST STATE
  // ======================================

  let lastPublicQuery: JobSearchParams | null = null;

  let selectedLookup: string | null = null;

  // A unique token protects mutation
  // responses after logout or store reset.

  let mutationToken: symbol | null = null;

  // ======================================
  // STATE PATCH HELPER
  // ======================================

  // Maintain the original loading property
  // for existing components.

  function patchState(
    update:
      | Partial<JobStoreData>
      | ((state: JobState) => Partial<JobStoreData>),
  ) {
    set((state) => {
      const changes = typeof update === "function" ? update(state) : update;

      const nextState = {
        ...state,
        ...changes,
      };

      return {
        ...changes,

        loading:
          nextState.jobsLoading ||
          nextState.myJobsLoading ||
          nextState.selectedJobLoading,
      };
    });
  }

  // ======================================
  // ABORT READ REQUEST
  // ======================================

  function abortRead(type: ReadRequestType) {
    const controller = controllers[type];

    // Invalidate the request before
    // aborting its network operation.

    controllers[type] = null;

    controller?.abort();
  }

  // ======================================
  // START READ REQUEST
  // ======================================

  function startRead(type: ReadRequestType): AbortController {
    // Cancel the previous request for
    // this specific resource.

    abortRead(type);

    const controller = new AbortController();

    controllers[type] = controller;

    return controller;
  }

  // ======================================
  // CHECK CURRENT READ REQUEST
  // ======================================

  function isCurrentRead(
    type: ReadRequestType,
    controller: AbortController,
  ): boolean {
    return controllers[type] === controller && !controller.signal.aborted;
  }

  // ======================================
  // GENERIC READ REQUEST
  // ======================================

  async function runRead<T>(
    type: ReadRequestType,

    request: (signal: AbortSignal) => Promise<T>,

    onSuccess: (data: T, state: JobState) => Partial<JobStoreData>,

    initialChanges: Partial<JobStoreData> = {},
  ): Promise<T> {
    const controller = startRead(type);

    const { loadingKey, errorKey } = READ_STATE[type];

    patchState({
      ...initialChanges,

      [loadingKey]: true,

      [errorKey]: null,

      error: null,
    });

    try {
      const result = await request(controller.signal);

      // An old response must never
      // update the newer request state.

      if (!isCurrentRead(type, controller)) {
        throw createCancellationError();
      }

      patchState((state) => onSuccess(result, state));

      return result;
    } catch (error) {
      // Cancellation is not a
      // user-facing API error.

      if (!isCurrentRead(type, controller) || isCancelledRequest(error)) {
        throw createCancellationError();
      }

      const message = getErrorMessage(error);

      patchState({
        [errorKey]: message,

        error: message,
      });

      throw error;
    } finally {
      // Only the active request may
      // change its loading state.

      if (controllers[type] === controller) {
        controllers[type] = null;

        patchState({
          [loadingKey]: false,
        });
      }
    }
  }

  // ======================================
  // REFRESH RELATED JOB DATA
  // ======================================

  function refreshRelatedData(
    job: Job,
    previousJob: Job | undefined,
    type: MutationType,
  ) {
    const state = get();

    // ====================================
    // REFRESH PUBLIC JOBS
    // ====================================

    const affectsPublicJobs =
      job.status === "PUBLISHED" ||
      previousJob?.status === "PUBLISHED" ||
      type === "UPDATE" ||
      type === "CLOSE";

    if (affectsPublicJobs && lastPublicQuery !== null) {
      // Re-fetch the existing public
      // filters and pagination.

      void state
        .fetchJobs({
          ...lastPublicQuery,
        })
        .catch(() => undefined);
    }

    // ====================================
    // REFRESH IN-FLIGHT CLIENT JOBS
    // ====================================

    if (controllers.myJobs) {
      // A list request started before a
      // mutation could contain stale data.

      void state.fetchMyJobs().catch(() => undefined);
    }

    // ====================================
    // REFRESH IN-FLIGHT JOB DETAILS
    // ====================================

    if (
      controllers.selectedJob &&
      selectedLookup &&
      (selectedLookup === job.id || selectedLookup === job.slug)
    ) {
      void state.fetchJob(selectedLookup).catch(() => undefined);
    }
  }

  // ======================================
  // GENERIC JOB MUTATION
  // ======================================

  async function runMutation({
    type,
    request,
    jobId,
  }: MutationOptions): Promise<Job> {
    const currentState = get();

    // Prevent overlapping job mutations
    // in the same store instance.

    if (
      mutationToken ||
      currentState.submitting ||
      currentState.savingDraft ||
      currentState.draftLoading
    ) {
      throw new Error("Please wait until the current job operation finishes.");
    }

    // ====================================
    // MUTATION CONFIGURATION
    // ====================================

    const isDraftMutation = type === "CREATE_DRAFT" || type === "SAVE_DRAFT";

    const previousJob = jobId
      ? (currentState.myJobs.find((item) => item.id === jobId) ??
        currentState.jobs.find((item) => item.id === jobId) ??
        (currentState.selectedJob?.id === jobId
          ? currentState.selectedJob
          : undefined) ??
        (currentState.draftJob?.id === jobId
          ? currentState.draftJob
          : undefined))
      : undefined;

    // ====================================
    // CREATE MUTATION TOKEN
    // ====================================

    const token = Symbol("job-mutation");

    mutationToken = token;

    patchState({
      submitting: !isDraftMutation,

      savingDraft: isDraftMutation,

      mutationError: null,

      error: null,

      ...(isDraftMutation ? { draftError: null } : {}),
    });

    try {
      const job = await request();

      // The authenticated session may
      // have changed during this request.

      if (mutationToken !== token) {
        throw createCancellationError();
      }

      // ==================================
      // SYNCHRONIZE STORE DATA
      // ==================================

      patchState((state) => ({
        ...synchronizeJob(state, job),

        ...(isDraftMutation
          ? {
              draftJob:
                job.status === "DRAFT" || job.status === "REJECTED"
                  ? job
                  : null,
            }
          : {}),
      }));

      // ==================================
      // REFRESH RELATED DATA
      // ==================================

      refreshRelatedData(job, previousJob, type);

      return job;
    } catch (error) {
      if (mutationToken !== token) {
        throw createCancellationError();
      }

      if (!isCancelledRequest(error)) {
        const message = getErrorMessage(error);

        patchState({
          mutationError: message,

          error: message,

          ...(isDraftMutation ? { draftError: message } : {}),
        });
      }

      throw error;
    } finally {
      // Never unlock a newer operation
      // after a store or session reset.

      if (mutationToken === token) {
        mutationToken = null;

        patchState({
          submitting: false,

          savingDraft: false,
        });
      }
    }
  }

  // ======================================
  // STORE RETURN
  // ======================================

  return {
    ...createInitialState(),

    // ====================================
    // FETCH PUBLIC JOBS
    // GET /jobs
    // ====================================

    fetchJobs: async (params = {}) => {
      const query = {
        ...params,
      };

      lastPublicQuery = query;

      try {
        await runRead(
          "jobs",

          (signal) =>
            jobApi.getJobs(query, {
              signal,
            }),

          (result) => ({
            jobs: result.items,

            pagination: result.pagination,
          }),
        );
      } catch (error) {
        if (isCancelledRequest(error)) {
          return;
        }

        throw error;
      }
    },

    // ====================================
    // FETCH CLIENT JOBS
    // GET /jobs/mine/list
    // ====================================

    fetchMyJobs: async () => {
      try {
        await runRead(
          "myJobs",

          (signal) =>
            jobApi.getMyJobs({
              signal,
            }),

          (jobs) => ({
            myJobs: sortJobs(jobs),
          }),
        );
      } catch (error) {
        if (isCancelledRequest(error)) {
          return;
        }

        throw error;
      }
    },

    // ====================================
    // FETCH SINGLE JOB
    // GET /jobs/:id
    // ====================================

    fetchJob: async (id) => {
      selectedLookup = id;

      try {
        await runRead(
          "selectedJob",

          (signal) =>
            jobApi.getJob(id, {
              signal,
            }),

          (job) => ({
            selectedJob: job,
          }),

          {
            selectedJob: null,
          },
        );
      } catch (error) {
        if (isCancelledRequest(error)) {
          return;
        }

        throw error;
      }
    },

    // ====================================
    // CREATE JOB
    // POST /jobs
    // ====================================

    createJob: async (payload) =>
      runMutation({
        type: "CREATE",

        request: () => jobApi.createJob(payload),
      }),

    // ====================================
    // UPDATE JOB
    // PATCH /jobs/:id
    // ====================================

    updateJob: async (id, payload) =>
      runMutation({
        type: "UPDATE",

        jobId: id,

        request: () => jobApi.updateJob(id, payload),
      }),

    // ====================================
    // CREATE JOB POSTING DRAFT
    // POST /jobs/drafts
    // ====================================

    createJobPostingDraft: async (payload) =>
      runMutation({
        type: "CREATE_DRAFT",

        request: () => jobApi.createJobPostingDraft(payload),
      }),

    // ====================================
    // FETCH EXISTING JOB DRAFT
    // GET /jobs/drafts/:id
    // ====================================

    fetchJobPostingDraft: async (id) => {
      if (get().savingDraft || get().submitting || mutationToken) {
        throw new Error(
          "Please wait until the current job operation finishes.",
        );
      }

      // Reject cancelled draft requests
      // instead of returning stale data
      // to the job posting wizard.

      return runRead(
        "draftJob",

        (signal) =>
          jobApi.getJobPostingDraft(id, {
            signal,
          }),

        (job, state) => ({
          myJobs: sortJobs(upsertJob(state.myJobs, job)),

          draftJob: job,
        }),

        {
          draftJob: null,
        },
      );
    },

    // ====================================
    // SAVE JOB POSTING STEP
    // PATCH /jobs/drafts/:id/step
    // ====================================

    saveJobPostingStep: async (id, payload) =>
      runMutation({
        type: "SAVE_DRAFT",

        jobId: id,

        request: () => jobApi.saveJobPostingStep(id, payload),
      }),

    // ====================================
    // SUBMIT JOB FOR ADMIN REVIEW
    // POST /jobs/:id/submit
    // ====================================

    submitJob: async (id) =>
      runMutation({
        type: "SUBMIT",

        jobId: id,

        request: () => jobApi.submitJob(id),
      }),

    // ====================================
    // CLOSE JOB
    // POST /jobs/:id/close
    // ====================================

    closeJob: async (id) =>
      runMutation({
        type: "CLOSE",

        jobId: id,

        request: () => jobApi.closeJob(id),
      }),

    // ====================================
    // CANCEL FETCH JOBS
    // ====================================

    cancelFetchJobs: () => {
      abortRead("jobs");

      patchState({
        jobsLoading: false,
      });
    },

    // ====================================
    // CANCEL FETCH MY JOBS
    // ====================================

    cancelFetchMyJobs: () => {
      abortRead("myJobs");

      patchState({
        myJobsLoading: false,
      });
    },

    // ====================================
    // CLEAR SELECTED JOB
    // ====================================

    clearSelectedJob: () => {
      abortRead("selectedJob");

      selectedLookup = null;

      patchState({
        selectedJob: null,

        selectedJobLoading: false,

        selectedJobError: null,
      });
    },

    // ====================================
    // CLEAR JOB POSTING DRAFT
    // ====================================

    clearDraftJob: () => {
      // Do not clear a draft while a
      // mutation is being processed.

      if (get().savingDraft || get().submitting || mutationToken) {
        return;
      }

      abortRead("draftJob");

      patchState({
        draftJob: null,

        draftLoading: false,

        draftError: null,

        error: null,
      });
    },

    // ====================================
    // CLEAR ERROR
    // ====================================

    clearError: () => {
      patchState({
        error: null,

        jobsError: null,

        myJobsError: null,

        selectedJobError: null,

        draftError: null,

        mutationError: null,
      });
    },

    // ====================================
    // RESET PRIVATE USER STATE
    // ====================================

    // Use when the authenticated user
    // changes or logs out.
    //
    // Public job listings are preserved.

    resetPrivateState: () => {
      abortRead("myJobs");

      abortRead("selectedJob");

      abortRead("draftJob");

      // Invalidate in-flight private
      // mutation responses.

      mutationToken = null;

      selectedLookup = null;

      patchState((state) => ({
        myJobs: [],

        myJobsLoading: false,

        myJobsError: null,

        selectedJob: null,

        selectedJobLoading: false,

        selectedJobError: null,

        draftJob: null,

        draftLoading: false,

        savingDraft: false,

        draftError: null,

        submitting: false,

        mutationError: null,

        error: state.jobsError,
      }));
    },

    // ====================================
    // RESET ENTIRE JOB STORE
    // ====================================

    resetStore: () => {
      abortRead("jobs");

      abortRead("myJobs");

      abortRead("selectedJob");

      abortRead("draftJob");

      mutationToken = null;

      selectedLookup = null;

      lastPublicQuery = null;

      set(createInitialState());
    },
  };
});

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useJobStore;
