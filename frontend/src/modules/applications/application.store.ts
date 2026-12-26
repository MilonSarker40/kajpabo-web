import { create } from "zustand";
import axios from "axios";

import { applicationApi } from "./application.api";

import type {
  Application,
  ApplicationDraft,
  ApplicationResumeUploadResponse,
  CreateApplicationPayload,
  SaveApplicationDraftPayload,
  UpdatableApplicationStatus,
} from "./application.types";

// ==========================================
// STORE INTERFACE
// ==========================================

interface ApplicationStore {
  // ========================================
  // STATE
  // ========================================

  applications: Application[];

  jobApplicants: Application[];

  draft: ApplicationDraft | null;

  loading: boolean;

  submitting: boolean;

  savingDraft: boolean;

  uploadingResume: boolean;

  error: string | null;

  // ========================================
  // APPLICATION ACTIONS
  // ========================================

  fetchMyApplications: () => Promise<void>;

  fetchJobApplicants: (jobId: string) => Promise<void>;

  createApplication: (
    payload: CreateApplicationPayload,
  ) => Promise<Application>;

  updateApplicationStatus: (
    id: string,
    status: UpdatableApplicationStatus,
  ) => Promise<Application>;

  withdrawApplication: (id: string) => Promise<void>;

  // ========================================
  // DRAFT ACTIONS
  // ========================================

  fetchDraft: (jobId: string) => Promise<ApplicationDraft | null>;

  saveDraft: (
    jobId: string,
    payload: SaveApplicationDraftPayload,
  ) => Promise<ApplicationDraft>;

  deleteDraft: (jobId: string) => Promise<void>;

  // ========================================
  // RESUME ACTIONS
  // ========================================

  uploadApplicationResume: (
    file: File,
  ) => Promise<ApplicationResumeUploadResponse>;

  // ========================================
  // UTILITY ACTIONS
  // ========================================

  hasAppliedForJob: (jobId: string) => boolean;

  getApplicationByJobId: (jobId: string) => Application | undefined;

  clearDraft: () => void;

  clearJobApplicants: () => void;

  clearError: () => void;

  resetStore: () => void;
}

// ==========================================
// INITIAL STATE
// ==========================================

const initialState = {
  applications: [] as Application[],

  jobApplicants: [] as Application[],

  draft: null as ApplicationDraft | null,

  loading: false,

  submitting: false,

  savingDraft: false,

  uploadingResume: false,

  error: null as string | null,
};

// ==========================================
// REQUEST TYPES
// ==========================================

type ActivityKey = "loading" | "submitting" | "savingDraft" | "uploadingResume";

interface RequestOptions {
  fallback?: string;

  isCurrent?: () => boolean;

  conflictMessage?: string;
}

// ==========================================
// RESUME CONFIGURATION
// ==========================================

const MAX_RESUME_SIZE = 5 * 1024 * 1024;

const ALLOWED_RESUME_TYPE = "application/pdf";

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
  conflictMessage?: string,
): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;

    const responseMessage = error.response?.data?.message;

    if (typeof responseMessage === "string" && responseMessage.trim()) {
      return responseMessage;
    }

    switch (status) {
      case 400:
        return "Invalid request. Please check your information.";

      case 401:
        return "Your session has expired. Please log in.";

      case 403:
        return "You do not have permission to perform this action.";

      case 404:
        return "The requested information could not be found.";

      case 409:
        return (
          conflictMessage ||
          "This information has changed. Please refresh and try again."
        );

      case 413:
        return "The uploaded file is too large.";

      case 429:
        return "Too many requests. Please try again later.";

      case 500:
      case 502:
      case 503:
        return "Server error. Please try again later.";

      default:
        if (!error.response) {
          return "Unable to connect to the server. Please check your connection.";
        }

        return fallback;
    }
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}

// ==========================================
// MERGE APPLICATION DATA
// ==========================================

// Status update endpoints may return only
// application information and basic relations.
//
// Preserve existing job, employee, profile,
// and resume information when fields are omitted.

function mergeApplication(
  previous: Application,
  updated: Application,
): Application {
  return {
    ...previous,
    ...updated,

    job: updated.job
      ? {
          ...previous.job,
          ...updated.job,

          client: updated.job.client ?? previous.job?.client,
        }
      : previous.job,

    employee: updated.employee
      ? {
          ...previous.employee,
          ...updated.employee,

          profile:
            updated.employee.profile !== undefined
              ? updated.employee.profile
              : previous.employee?.profile,

          resumes: updated.employee.resumes ?? previous.employee?.resumes,
        }
      : previous.employee,
  };
}

// ==========================================
// UPSERT APPLICATION
// ==========================================

function upsertApplication(
  applications: Application[],
  application: Application,
): Application[] {
  const existing = applications.find(
    (item) => item.id === application.id || item.jobId === application.jobId,
  );

  if (!existing) {
    return [application, ...applications];
  }

  return applications.map((item) =>
    item.id === existing.id ? mergeApplication(item, application) : item,
  );
}

// ==========================================
// UPDATE APPLICATION IN LIST
// ==========================================

function updateApplicationInList(
  applications: Application[],
  updated: Application,
): Application[] {
  return applications.map((application) =>
    application.id === updated.id
      ? mergeApplication(application, updated)
      : application,
  );
}

// ==========================================
// RESUME VALIDATION
// ==========================================

function validateResume(file: File): void {
  if (!file) {
    throw new Error("Please select a resume file.");
  }

  const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");

  const hasValidMimeType = !file.type || file.type === ALLOWED_RESUME_TYPE;

  if (!hasPdfExtension || !hasValidMimeType) {
    throw new Error("Only PDF resume files are allowed.");
  }

  if (file.size === 0) {
    throw new Error("The selected resume file is empty.");
  }

  if (file.size > MAX_RESUME_SIZE) {
    throw new Error("Resume file size must not exceed 5 MB.");
  }
}

// ==========================================
// ZUSTAND APPLICATION STORE
// ==========================================

export const useApplicationStore = create<ApplicationStore>((set, get) => {
  // ======================================
  // REQUEST TRACKING
  // ======================================

  let sessionVersion = 0;

  let myApplicationsRequestVersion = 0;

  let jobApplicantsRequestVersion = 0;

  let draftRequestVersion = 0;

  let myApplicationsRevision = 0;

  let jobApplicantsRevision = 0;

  let activeApplicantsJobId: string | null = null;

  let activeDraftJobId: string | null = null;

  let creatingJobId: string | null = null;

  // ======================================
  // ACTIVITY COUNTERS
  // ======================================

  const activityCounts: Record<ActivityKey, number> = {
    loading: 0,
    submitting: 0,
    savingDraft: 0,
    uploadingResume: 0,
  };

  function getActivityState() {
    return {
      loading: activityCounts.loading > 0,

      submitting: activityCounts.submitting > 0,

      savingDraft: activityCounts.savingDraft > 0,

      uploadingResume: activityCounts.uploadingResume > 0,
    };
  }

  // ======================================
  // TRACK ASYNC REQUEST
  // ======================================

  async function runRequest<T>(
    activity: ActivityKey,
    action: (isActive: () => boolean) => Promise<T>,
    options: RequestOptions = {},
  ): Promise<T> {
    const currentSession = sessionVersion;

    const isActive = () => sessionVersion === currentSession;

    activityCounts[activity] += 1;

    set({
      ...getActivityState(),
      error: null,
    });

    try {
      return await action(isActive);
    } catch (error) {
      if (isActive() && (!options.isCurrent || options.isCurrent())) {
        set({
          error: getErrorMessage(
            error,
            options.fallback,
            options.conflictMessage,
          ),
        });
      }

      throw error;
    } finally {
      if (isActive()) {
        activityCounts[activity] = Math.max(0, activityCounts[activity] - 1);

        set(getActivityState());
      }
    }
  }

  // ======================================
  // DRAFT REQUEST QUEUE
  // ======================================

  const draftQueues = new Map<string, Promise<void>>();

  function enqueueDraft<T>(
    jobId: string,
    action: () => Promise<T>,
  ): Promise<T> {
    const previous = draftQueues.get(jobId) ?? Promise.resolve();

    const task = previous.then(action);

    const completion = task.then(
      () => undefined,
      () => undefined,
    );

    draftQueues.set(jobId, completion);

    void completion.then(() => {
      if (draftQueues.get(jobId) === completion) {
        draftQueues.delete(jobId);
      }
    });

    return task;
  }

  // ======================================
  // PREVENT DUPLICATE SUBMISSIONS
  // ======================================

  function ensureNotSubmitting(): void {
    if (get().submitting) {
      throw new Error("Another application request is already in progress.");
    }
  }

  // ======================================
  // STORE ACTIONS
  // ======================================

  return {
    ...initialState,

    // ====================================
    // CHECK IF EMPLOYEE ALREADY APPLIED
    // ====================================

    hasAppliedForJob: (jobId) => {
      return get().applications.some(
        (application) => application.jobId === jobId,
      );
    },

    // ====================================
    // GET APPLICATION BY JOB ID
    // ====================================

    getApplicationByJobId: (jobId) => {
      return get().applications.find(
        (application) => application.jobId === jobId,
      );
    },

    // ====================================
    // EMPLOYEE: FETCH MY APPLICATIONS
    // ====================================

    fetchMyApplications: async () => {
      const requestVersion = ++myApplicationsRequestVersion;

      const revision = myApplicationsRevision;

      const isCurrent = () => requestVersion === myApplicationsRequestVersion;

      await runRequest(
        "loading",

        async (isActive) => {
          const applications = await applicationApi.getMyApplications();

          if (
            !isActive() ||
            !isCurrent() ||
            revision !== myApplicationsRevision
          ) {
            return;
          }

          set({
            applications,
          });
        },

        {
          isCurrent,

          fallback: "Unable to load your applications.",
        },
      );
    },

    // ====================================
    // CLIENT: FETCH JOB APPLICANTS
    // ====================================

    fetchJobApplicants: async (jobId) => {
      const requestVersion = ++jobApplicantsRequestVersion;

      const revision = jobApplicantsRevision;

      if (activeApplicantsJobId !== jobId) {
        activeApplicantsJobId = jobId;

        set({
          jobApplicants: [],
        });
      }

      const isCurrent = () =>
        requestVersion === jobApplicantsRequestVersion &&
        activeApplicantsJobId === jobId;

      await runRequest(
        "loading",

        async (isActive) => {
          const jobApplicants = await applicationApi.getJobApplicants(jobId);

          if (
            !isActive() ||
            !isCurrent() ||
            revision !== jobApplicantsRevision
          ) {
            return;
          }

          set({
            jobApplicants,
          });
        },

        {
          isCurrent,

          fallback: "Unable to load job applicants.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: CREATE APPLICATION
    // ====================================

    createApplication: async (payload) => {
      ensureNotSubmitting();

      if (get().hasAppliedForJob(payload.jobId)) {
        const message = "You have already applied for this job.";

        set({
          error: message,
        });

        throw new Error(message);
      }

      creatingJobId = payload.jobId;

      const currentSession = sessionVersion;

      try {
        return await runRequest(
          "submitting",

          async (isActive) => {
            // Wait for existing autosave requests.
            await draftQueues.get(payload.jobId);

            if (!isActive()) {
              throw new Error("Application request cancelled.");
            }

            const application = await applicationApi.createApplication(payload);

            if (!isActive()) {
              return application;
            }

            myApplicationsRevision += 1;

            const shouldClearDraft =
              activeDraftJobId === payload.jobId ||
              get().draft?.jobId === payload.jobId;

            if (shouldClearDraft) {
              draftRequestVersion += 1;

              activeDraftJobId = null;
            }

            set((state) => ({
              applications: upsertApplication(state.applications, application),

              draft: shouldClearDraft ? null : state.draft,
            }));

            return application;
          },

          {
            fallback: "Unable to submit your application.",

            conflictMessage: "You have already applied for this job.",
          },
        );
      } finally {
        if (currentSession === sessionVersion) {
          creatingJobId = null;
        }
      }
    },

    // ====================================
    // CLIENT: UPDATE APPLICATION STATUS
    // ====================================

    updateApplicationStatus: async (id, status) => {
      ensureNotSubmitting();

      return runRequest(
        "submitting",

        async (isActive) => {
          const updated = await applicationApi.updateApplicationStatus(
            id,
            status,
          );

          if (!isActive()) {
            return updated;
          }

          myApplicationsRevision += 1;

          jobApplicantsRevision += 1;

          const previous =
            get().jobApplicants.find((item) => item.id === id) ??
            get().applications.find((item) => item.id === id);

          const merged = previous
            ? mergeApplication(previous, updated)
            : updated;

          set((state) => ({
            applications: updateApplicationInList(state.applications, updated),

            jobApplicants: updateApplicationInList(
              state.jobApplicants,
              updated,
            ),
          }));

          return merged;
        },

        {
          fallback: "Unable to update application status.",

          conflictMessage:
            "The application status has changed. Please refresh and try again.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: WITHDRAW APPLICATION
    // ====================================

    withdrawApplication: async (id) => {
      ensureNotSubmitting();

      await runRequest(
        "submitting",

        async (isActive) => {
          const updated = await applicationApi.withdrawApplication(id);

          if (!isActive()) {
            return;
          }

          myApplicationsRevision += 1;

          jobApplicantsRevision += 1;

          set((state) => ({
            applications: updateApplicationInList(state.applications, updated),

            jobApplicants: updateApplicationInList(
              state.jobApplicants,
              updated,
            ),
          }));
        },

        {
          fallback: "Unable to withdraw your application.",

          conflictMessage: "This application can no longer be withdrawn.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: FETCH APPLICATION DRAFT
    // ====================================

    fetchDraft: async (jobId) => {
      const requestVersion = ++draftRequestVersion;

      activeDraftJobId = jobId;

      set((state) => ({
        draft: state.draft?.jobId === jobId ? state.draft : null,
      }));

      const isCurrent = () =>
        requestVersion === draftRequestVersion && activeDraftJobId === jobId;

      return runRequest(
        "loading",

        async (isActive) => {
          // Wait for pending draft changes.
          await draftQueues.get(jobId);

          if (!isActive()) {
            throw new Error("Draft request cancelled.");
          }

          let draft: ApplicationDraft | null;

          try {
            draft = await applicationApi.getDraft(jobId);
          } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 404) {
              draft = null;
            } else {
              throw error;
            }
          }

          if (isActive() && isCurrent()) {
            set({
              draft,
            });
          }

          return draft;
        },

        {
          isCurrent,

          fallback: "Unable to load application draft.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: SAVE APPLICATION DRAFT
    // ====================================

    saveDraft: async (jobId, payload) => {
      if (creatingJobId === jobId || get().hasAppliedForJob(jobId)) {
        throw new Error(
          "Draft changes are not allowed during or after application submission.",
        );
      }

      if (!activeDraftJobId) {
        activeDraftJobId = jobId;
      }

      const requestVersion =
        activeDraftJobId === jobId ? ++draftRequestVersion : -1;

      const isCurrent = () =>
        requestVersion === draftRequestVersion && activeDraftJobId === jobId;

      return runRequest(
        "savingDraft",

        async (isActive) => {
          return enqueueDraft(
            jobId,

            async () => {
              if (!isActive()) {
                throw new Error("Draft save cancelled.");
              }

              const draft = await applicationApi.saveDraft(jobId, payload);

              if (isActive() && isCurrent()) {
                set({
                  draft,
                });
              }

              return draft;
            },
          );
        },

        {
          isCurrent,

          fallback: "Unable to save your application draft.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: DELETE APPLICATION DRAFT
    // ====================================

    deleteDraft: async (jobId) => {
      const requestVersion =
        activeDraftJobId === jobId ? ++draftRequestVersion : -1;

      const isCurrent = () =>
        requestVersion === draftRequestVersion && activeDraftJobId === jobId;

      await runRequest(
        "savingDraft",

        async (isActive) => {
          await enqueueDraft(
            jobId,

            async () => {
              if (!isActive()) {
                throw new Error("Draft deletion cancelled.");
              }

              await applicationApi.deleteDraft(jobId);

              if (isActive() && isCurrent()) {
                activeDraftJobId = null;

                set({
                  draft: null,
                });
              }
            },
          );
        },

        {
          fallback: "Unable to delete application draft.",
        },
      );
    },

    // ====================================
    // EMPLOYEE: UPLOAD APPLICATION RESUME
    // ====================================

    uploadApplicationResume: async (file) => {
      if (get().uploadingResume) {
        throw new Error("A resume upload is already in progress.");
      }

      return runRequest(
        "uploadingResume",

        async () => {
          validateResume(file);

          return applicationApi.uploadApplicationResume(file);
        },

        {
          fallback: "Unable to upload your resume.",
        },
      );
    },

    // ====================================
    // CLEAR DRAFT
    // ====================================

    clearDraft: () => {
      draftRequestVersion += 1;

      activeDraftJobId = null;

      set({
        draft: null,
      });
    },

    // ====================================
    // CLEAR JOB APPLICANTS
    // ====================================

    clearJobApplicants: () => {
      jobApplicantsRequestVersion += 1;

      activeApplicantsJobId = null;

      set({
        jobApplicants: [],
      });
    },

    // ====================================
    // CLEAR ERROR
    // ====================================

    clearError: () => {
      set({
        error: null,
      });
    },

    // ====================================
    // RESET STORE
    // ====================================

    resetStore: () => {
      sessionVersion += 1;

      myApplicationsRequestVersion += 1;

      jobApplicantsRequestVersion += 1;

      draftRequestVersion += 1;

      myApplicationsRevision = 0;

      jobApplicantsRevision = 0;

      activeApplicantsJobId = null;

      activeDraftJobId = null;

      creatingJobId = null;

      draftQueues.clear();

      activityCounts.loading = 0;

      activityCounts.submitting = 0;

      activityCounts.savingDraft = 0;

      activityCounts.uploadingResume = 0;

      set({
        ...initialState,
        applications: [],
        jobApplicants: [],
      });
    },
  };
});

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useApplicationStore;
