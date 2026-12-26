"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  Loader2,
  CheckCircle2,
  Plus,
  Trash2,
  ArrowLeft,
  Upload,
  FileText,
  AlertCircle,
} from "lucide-react";

import ApplicationStepper from "./ApplicationStepper";
import ResumeSelector from "./ResumeSelector";
import ApplicationCVSelector from "./ApplicationCVSelector";
import ApplicationReview from "./ApplicationReview";

import { useApplicationStore } from "@/modules/applications/application.store";
import { profileApi } from "@/modules/profile/profile.api";
import {
  APPLICATION_DRAFT_AUTOSAVE_DELAY,
  APPLICATION_RESUME_ACCEPT,
  APPLICATION_RESUME_MIME_TYPE,
  MAX_COVER_LETTER_LENGTH,
  MIN_COVER_LETTER_LENGTH,
  normalizeApplicationStep,
  getNextApplicationStep,
  getPreviousApplicationStep,
  validateApplicationResume,
  validateCoverLetter as getCoverLetterError,
} from "@/modules/applications/application.constants";
import { useAuthStore } from "@/modules/auth/auth.store";
import { getResumeFileUrl } from "@/modules/resume/resume.api";
import type {
  CVContent,
  CVEmploymentType,
  CVTemplate,
} from "@/modules/cv/cv.types";

import type {
  ApplicationDraftFormData,
  ApplicationResume,
  ApplicationStep,
  SaveApplicationDraftPayload,
} from "@/modules/applications/application.types";

import type { ProfileUser } from "@/modules/profile/profile.api";
import type { Resume } from "@/modules/resume/resume.types";

// ==========================================
// PROPS
// ==========================================

interface ApplicationFormProps {
  jobId: string;
  jobTitle: string;
  resumes: ApplicationResume[];
}

// ==========================================
// FORM TYPES
// ==========================================

interface EducationItem {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  description: string;
}

interface ExperienceItem {
  company: string;
  position: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  description: string;
}

interface EmployeeForm {
  dateOfBirth: string;
  district: string;
  address: string;
  headline: string;
  summary: string;
  skills: string[];
  portfolioUrl: string;
  availability: string;
  education: EducationItem[];
  experience: ExperienceItem[];
}

// ==========================================
// INITIAL VALUES
// ==========================================

const initialForm: ApplicationDraftFormData = {
  coverLetter: "",
  resumeUrl: "",
};

const emptyEducation: EducationItem = {
  institution: "",
  degree: "",
  fieldOfStudy: "",
  startYear: "",
  endYear: "",
  description: "",
};

const emptyExperience: ExperienceItem = {
  company: "",
  position: "",
  employmentType: "",
  location: "",
  startDate: "",
  endDate: "",
  currentlyWorking: false,
  description: "",
};

const initialEmployeeForm: EmployeeForm = {
  dateOfBirth: "",
  district: "",
  address: "",
  headline: "",
  summary: "",
  skills: [],
  portfolioUrl: "",
  availability: "",
  education: [],
  experience: [],
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toDateInput(value?: unknown): string {
  if (typeof value !== "string" || !value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value.slice(0, 10);
  }

  return date.toISOString().slice(0, 10);
}

function normalizeEducation(value: unknown): EducationItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => {
    const data = isRecord(item) ? item : {};

    return {
      institution: String(data.institution ?? ""),
      degree: String(data.degree ?? ""),
      fieldOfStudy: String(data.fieldOfStudy ?? data.department ?? ""),
      startYear: String(data.startYear ?? ""),
      endYear: String(data.endYear ?? ""),
      description: String(data.description ?? ""),
    };
  });
}

function normalizeExperience(value: unknown): ExperienceItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => {
    const data = isRecord(item) ? item : {};

    return {
      company: String(data.company ?? data.companyName ?? ""),
      position: String(data.position ?? data.jobTitle ?? ""),
      employmentType: String(data.employmentType ?? ""),
      location: String(data.location ?? ""),
      startDate: toDateInput(data.startDate),
      endDate: toDateInput(data.endDate),
      currentlyWorking: data.currentlyWorking === true,
      description: String(data.description ?? ""),
    };
  });
}

function normalizeEmployeeForm(
  value: unknown,
  fallback: EmployeeForm = initialEmployeeForm,
): EmployeeForm {
  if (!isRecord(value)) {
    return fallback;
  }

  return {
    dateOfBirth:
      typeof value.dateOfBirth === "string"
        ? toDateInput(value.dateOfBirth)
        : fallback.dateOfBirth,

    district:
      typeof value.district === "string" ? value.district : fallback.district,

    address:
      typeof value.address === "string" ? value.address : fallback.address,

    headline:
      typeof value.headline === "string" ? value.headline : fallback.headline,

    summary:
      typeof value.summary === "string" ? value.summary : fallback.summary,

    skills: Array.isArray(value.skills)
      ? value.skills.filter(
          (skill): skill is string => typeof skill === "string",
        )
      : fallback.skills,

    portfolioUrl:
      typeof value.portfolioUrl === "string"
        ? value.portfolioUrl
        : fallback.portfolioUrl,

    availability:
      typeof value.availability === "string"
        ? value.availability
        : fallback.availability,

    education:
      value.education !== undefined
        ? normalizeEducation(value.education)
        : fallback.education,

    experience:
      value.experience !== undefined
        ? normalizeExperience(value.experience)
        : fallback.experience,
  };
}

function isConflictError(error: unknown): boolean {
  if (!isRecord(error)) {
    return false;
  }

  const response = error.response;

  return isRecord(response) && response.status === 409;
}

// ==========================================
// APPLICATION CV / RESUME HELPERS
// ==========================================

const DEFAULT_CV_TEMPLATE: CVTemplate = "MODERN_PROFESSIONAL";
const CV_TEMPLATES: CVTemplate[] = [
  "MODERN_PROFESSIONAL",
  "CREATIVE",
  "ATS_FRIENDLY",
  "EXECUTIVE",
  "FRESH_GRADUATE",
  "ELEGANT",
];

type ResumeSource = "upload" | "generated";

function normalizeTemplate(value: unknown): CVTemplate {
  return (
    CV_TEMPLATES.find((template) => template === value) ?? DEFAULT_CV_TEMPLATE
  );
}

function resumePath(fileUrl: string): URL | null {
  try {
    const url = new URL(getResumeFileUrl(fileUrl));
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function isPdfResume(fileUrl: string): boolean {
  return Boolean(resumePath(fileUrl)?.pathname.toLowerCase().endsWith(".pdf"));
}

function isApplicationUpload(fileUrl: string): boolean {
  const url = resumePath(fileUrl);
  const backend = resumePath("/uploads/application-resumes/");
  return Boolean(
    url &&
    backend &&
    url.origin === backend.origin &&
    /^\/uploads\/application-resumes\/[a-z0-9._-]+\.pdf$/i.test(url.pathname),
  );
}

function restoreApplicationResume(
  value: unknown,
  selectedUrl: string,
): ApplicationResume | null {
  if (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.fileUrl === "string" &&
    isApplicationUpload(value.fileUrl)
  ) {
    return {
      id: value.id,
      title:
        typeof value.title === "string" && value.title.trim()
          ? value.title
          : "Application Resume",
      fileUrl: value.fileUrl,
      isDefault: false,
    };
  }

  // Older drafts saved only the URL. This ID is just a UI key, never
  // submitted as a database ID. The server validates ownership on apply.
  if (isApplicationUpload(selectedUrl)) {
    const title =
      resumePath(selectedUrl)?.pathname.split("/").pop() ||
      "Application Resume";
    return {
      id: `restored:${selectedUrl}`,
      title,
      fileUrl: selectedUrl,
      isDefault: false,
    };
  }

  return null;
}

function mergeSkills(skills: string[], pending: string): string[] {
  const unique = new Map<string, string>();

  for (const item of [...skills, ...pending.split(",")]) {
    const skill = item.trim();

    if (skill && !unique.has(skill.toLowerCase())) {
      unique.set(skill.toLowerCase(), skill);
    }
  }

  return Array.from(unique.values());
}

function normalizeCVEmploymentType(
  value: string,
): CVEmploymentType | undefined {
  const normalized = value
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  const allowed: CVEmploymentType[] = [
    "FULL_TIME",
    "PART_TIME",
    "CONTRACT",
    "INTERNSHIP",
    "FREELANCE",
  ];

  return allowed.find((type) => type === normalized);
}

function mapApplicationToCVContent(
  employee: ProfileUser | null,
  form: EmployeeForm,
  pendingSkills: string,
): CVContent {
  return {
    personalInfo: {
      fullName: employee?.name?.trim() ?? "",
      email: employee?.email?.trim() ?? "",
      phone: employee?.phone?.trim() ?? "",
      address: form.address.trim(),
      city: form.district.trim(),
      country: "",
      professionalTitle: form.headline.trim(),
      summary: form.summary.trim(),
      photoUrl: "",
    },
    education: form.education
      .filter((item) => item.institution.trim() || item.degree.trim())
      .map((item) => ({
        institution: item.institution.trim(),
        degree: item.degree.trim(),
        fieldOfStudy: item.fieldOfStudy.trim(),
        startDate: item.startYear.trim(),
        endDate: item.endYear.trim(),
        description: item.description.trim(),
      })),
    experience: form.experience
      .filter((item) => item.company.trim() || item.position.trim())
      .map((item) => ({
        company: item.company.trim(),
        position: item.position.trim(),
        employmentType: normalizeCVEmploymentType(item.employmentType) ?? null,
        location: item.location.trim(),
        startDate: item.startDate,
        endDate: item.currentlyWorking ? "" : item.endDate,
        currentlyWorking: item.currentlyWorking,
        description: item.description.trim(),
      })),
    skills: mergeSkills(form.skills, pendingSkills),
    projects: [],
    certifications: [],
    languages: [],
    references: "",
  };
}

// Change detection only, not a security or ownership check.
// Do not duplicate the applicant's personal data in the draft metadata.
function cvFingerprint(content: CVContent, template: CVTemplate): string {
  const input = JSON.stringify({ content, template });
  let hash = 2166136261;

  for (let index = 0; index < input.length; index++) {
    hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  }

  return `${input.length}:${(hash >>> 0).toString(16)}`;
}

// ==========================================
// COMPONENT
// ==========================================

export default function ApplicationForm(props: ApplicationFormProps) {
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!initialized) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center">
        <Loader2 size={28} className="mx-auto animate-spin text-blue-600" />
        <p className="mt-3 text-sm text-slate-500">Checking your session...</p>
      </div>
    );
  }

  if (!authenticated || user?.role !== "EMPLOYEE" || !user.id) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-600">
        Sign in with an employee account to apply for this job.
      </div>
    );
  }

  return (
    <ApplicationFormContent key={`${user.id}:${props.jobId}`} {...props} />
  );
}

function ApplicationFormContent({
  jobId,
  jobTitle,
  resumes,
}: ApplicationFormProps) {
  const router = useRouter();
  const employeeId = useAuthStore((state) =>
    state.isAuthenticated && state.user?.role === "EMPLOYEE"
      ? state.user.id
      : null,
  );

  const {
    submitting,
    savingDraft,
    error,
    fetchMyApplications,
    fetchDraft,
    saveDraft,
    createApplication,
    uploadApplicationResume,
    clearDraft,
    clearError,
  } = useApplicationStore();

  // ==========================================
  // STATE
  // ==========================================

  const [form, setForm] = useState<ApplicationDraftFormData>(initialForm);

  const [employee, setEmployee] = useState<ProfileUser | null>(null);

  const [employeeForm, setEmployeeForm] =
    useState<EmployeeForm>(initialEmployeeForm);

  const [currentStep, setCurrentStep] = useState<ApplicationStep>(1);

  const [draftLoaded, setDraftLoaded] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);

  // Existing application check
  const [applicationCheckLoaded, setApplicationCheckLoaded] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [applicationCheckError, setApplicationCheckError] = useState("");

  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const [skillsInput, setSkillsInput] = useState("");

  const [applicationResume, setApplicationResume] =
    useState<ApplicationResume | null>(null);

  const [uploadingResume, setUploadingResume] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [generatingCV, setGeneratingCV] = useState(false);
  const [finalSubmitting, setFinalSubmitting] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [autoSaveError, setAutoSaveError] = useState("");
  const resumesRef = useRef(resumes);
  const mountedRef = useRef(false);
  const lastRequestedDraftRef = useRef<string | null>(null);
  // Prevent delayed autosave callbacks from touching a completed application.
  const submissionSucceededRef = useRef(false);

  useEffect(() => {
    resumesRef.current = resumes;
  }, [resumes]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  function isCurrentEmployee() {
    const auth = useAuthStore.getState();
    return (
      mountedRef.current &&
      auth.isAuthenticated &&
      auth.user?.role === "EMPLOYEE" &&
      auth.user.id === employeeId
    );
  }
  const [selectedCVTemplate, setSelectedCVTemplate] =
    useState<CVTemplate>(DEFAULT_CV_TEMPLATE);
  const [resumeSource, setResumeSource] = useState<ResumeSource | null>(null);
  const [generatedFingerprint, setGeneratedFingerprint] = useState<
    string | null
  >(null);

  // Synchronous lock also covers two clicks before React re-renders.
  const operationRef = useRef(false);

  const formBusy =
    submitting ||
    savingStep ||
    uploadingResume ||
    generatingCV ||
    finalSubmitting;

  const applicationCVContent = useMemo(
    () => mapApplicationToCVContent(employee, employeeForm, skillsInput),
    [employee, employeeForm, skillsInput],
  );

  const currentCVFingerprint = useMemo(
    () => cvFingerprint(applicationCVContent, selectedCVTemplate),
    [applicationCVContent, selectedCVTemplate],
  );

  const profilePdfResumes = useMemo(
    () => resumes.filter((resume) => isPdfResume(resume.fileUrl)),
    [resumes],
  );

  const selectedResumeUrl =
    typeof form.resumeUrl === "string" ? form.resumeUrl : "";

  const generatedResumeIsStale = Boolean(
    applicationResume &&
    selectedResumeUrl === applicationResume.fileUrl &&
    resumeSource === "generated" &&
    generatedFingerprint !== currentCVFingerprint,
  );

  function hasExistingApplication(): boolean {
    return Boolean(
      employeeId &&
      useApplicationStore
        .getState()
        .applications.some(
          (application) =>
            application.jobId === jobId &&
            application.employeeId === employeeId,
        ),
    );
  }

  const resumeInputRef = useRef<HTMLInputElement>(null);

  // ==========================================
  // RESUME LIST
  // ==========================================

  const availableResumes = applicationResume
    ? [
        ...profilePdfResumes.filter(
          (resume) => resume.fileUrl !== applicationResume.fileUrl,
        ),
        applicationResume,
      ]
    : profilePdfResumes;

  // ==========================================
  // DRAFT PAYLOAD
  // ==========================================

  function getDraftPayload(
    step: number,
    nextEmployeeForm = employeeForm,
    nextSkillsInput = skillsInput,
  ): SaveApplicationDraftPayload {
    if (step !== 1 && step !== 2 && step !== 3 && step !== 4 && step !== 5) {
      throw new Error("Invalid application step.");
    }

    const validStep: ApplicationStep = step;

    return {
      currentStep: validStep,

      formData: {
        coverLetter:
          typeof form.coverLetter === "string" ? form.coverLetter : "",

        resumeUrl: typeof form.resumeUrl === "string" ? form.resumeUrl : "",

        employeeForm: nextEmployeeForm,
        skillsInput: nextSkillsInput,
        applicationResume,
        resumeSource,
        selectedCVTemplate,
        generatedFingerprint,
      },
    };
  }

  // ==========================================
  // GENERATED CV PDF ATTACH
  // ==========================================

  function handleGeneratedCVAttach(
    uploadedResume: Resume,
    generatedTemplate: CVTemplate,
  ) {
    if (!isCurrentEmployee()) throw new Error("Your session has changed.");
    if (
      !uploadedResume.id ||
      !uploadedResume.fileUrl ||
      !isApplicationUpload(uploadedResume.fileUrl)
    ) {
      throw new Error("The generated application resume is unavailable.");
    }

    const newResume: ApplicationResume = {
      id: uploadedResume.id,
      title: uploadedResume.title,
      fileUrl: uploadedResume.fileUrl,
      isDefault: uploadedResume.isDefault,
    };

    setApplicationResume(newResume);
    setResumeSource("generated");
    setSelectedCVTemplate(generatedTemplate);
    setGeneratedFingerprint(
      cvFingerprint(applicationCVContent, generatedTemplate),
    );
    updateForm("resumeUrl", newResume.fileUrl);

    setMessage("Generated CV PDF attached.");
  }

  function handleGeneratingChange(generating: boolean) {
    if (!isCurrentEmployee()) return;
    operationRef.current = generating;
    setGeneratingCV(generating);
  }

  // ==========================================
  // LOAD APPLICATION DATA
  // ==========================================

  useEffect(() => {
    let active = true;

    async function loadApplicationData() {
      submissionSucceededRef.current = false;
      lastRequestedDraftRef.current = null;
      setAutoSaveError("");
      setConfirmSubmit(false);
      setApplicationCheckLoaded(false);
      setApplicationCheckError("");
      setAlreadyApplied(false);

      setDraftLoaded(false);
      setProfileLoaded(false);

      setMessage("");
      setSubmitted(false);
      setApplicationResume(null);
      setResumeSource(null);
      setGeneratedFingerprint(null);
      setSelectedCVTemplate(DEFAULT_CV_TEMPLATE);

      // --------------------------------------
      // STEP 1: CHECK EXISTING APPLICATION
      // --------------------------------------

      try {
        if (!employeeId) {
          throw new Error("Employee authentication required.");
        }

        await fetchMyApplications();

        if (!active) return;

        const exists = Boolean(
          employeeId &&
          useApplicationStore
            .getState()
            .applications.some(
              (application) =>
                application.jobId === jobId &&
                application.employeeId === employeeId,
            ),
        );

        if (exists) {
          setAlreadyApplied(true);

          setApplicationCheckLoaded(true);
          setDraftLoaded(true);
          setProfileLoaded(true);

          // No need to load profile or draft.
          return;
        }

        setApplicationCheckLoaded(true);
      } catch (applicationError) {
        console.error("CHECK EXISTING APPLICATION ERROR:", applicationError);

        if (!active) return;

        setApplicationCheckError(
          "We could not verify whether you have already applied. Please try again.",
        );

        setApplicationCheckLoaded(true);
        setDraftLoaded(true);
        setProfileLoaded(true);

        // Do not allow another application when the check fails.
        return;
      }

      if (!active) return;

      // --------------------------------------
      // STEP 2: LOAD EMPLOYEE PROFILE
      // --------------------------------------

      let loadedEmployeeForm = initialEmployeeForm;

      try {
        const user = await profileApi.getMyProfile();

        if (!active) return;
        if (user.id !== employeeId) {
          throw new Error("Profile does not match the current account.");
        }

        setEmployee(user);

        const profile = user.profile;

        loadedEmployeeForm = {
          dateOfBirth: toDateInput(profile?.dateOfBirth),
          district: profile?.district ?? "",
          address: profile?.address ?? "",
          headline: profile?.headline ?? "",
          summary: profile?.summary ?? "",
          skills: profile?.skills ?? [],
          portfolioUrl: profile?.portfolioUrl ?? "",
          availability: profile?.availability ?? "",
          education: normalizeEducation(profile?.education),
          experience: normalizeExperience(profile?.experience),
        };

        setEmployeeForm(loadedEmployeeForm);
        setSkillsInput("");
      } catch (profileError) {
        console.error("LOAD EMPLOYEE PROFILE ERROR:", profileError);

        if (active) {
          const account = useAuthStore.getState().user;
          setEmployee(
            account && account.id === employeeId
              ? {
                  id: account.id,
                  name: account.name,
                  email: account.email,
                  phone: account.phone,
                  role: account.role,
                  profile: null,
                  resumes: [],
                }
              : null,
          );
          setEmployeeForm(initialEmployeeForm);

          setMessage(
            "Profile information could not be loaded. You can still continue and apply.",
          );
        }
      } finally {
        if (active) {
          setProfileLoaded(true);
        }
      }

      if (!active) return;

      // --------------------------------------
      // STEP 3: DEFAULT PROFILE RESUME
      // --------------------------------------

      const defaultResume = resumesRef.current.find(
        (resume) => resume.isDefault && isPdfResume(resume.fileUrl),
      );

      // --------------------------------------
      // STEP 4: LOAD APPLICATION DRAFT
      // --------------------------------------

      try {
        const savedDraft = await fetchDraft(jobId);

        if (!active) return;

        if (savedDraft) {
          const savedData = savedDraft.formData;

          const restoredEmployeeForm = normalizeEmployeeForm(
            savedData.employeeForm,
            loadedEmployeeForm,
          );

          const restoredSkillsInput =
            typeof savedData.skillsInput === "string"
              ? savedData.skillsInput
              : "";

          const restoredResumeUrl =
            typeof savedData.resumeUrl === "string"
              ? savedData.resumeUrl
              : (defaultResume?.fileUrl ?? "");

          const restoredResume = restoreApplicationResume(
            savedData.applicationResume,
            restoredResumeUrl,
          );

          setApplicationResume(restoredResume);
          setResumeSource(
            restoredResume
              ? savedData.resumeSource === "generated"
                ? "generated"
                : "upload"
              : null,
          );
          setGeneratedFingerprint(
            restoredResume && typeof savedData.generatedFingerprint === "string"
              ? savedData.generatedFingerprint
              : null,
          );
          setSelectedCVTemplate(
            normalizeTemplate(savedData.selectedCVTemplate),
          );

          setForm({
            coverLetter:
              typeof savedData.coverLetter === "string"
                ? savedData.coverLetter
                : "",

            resumeUrl: restoredResumeUrl,
          });

          setEmployeeForm(restoredEmployeeForm);
          setSkillsInput(restoredSkillsInput);

          setCurrentStep(normalizeApplicationStep(savedDraft.currentStep));

          setMessage("Your previous application draft has been restored.");
        } else {
          setForm({
            ...initialForm,
            resumeUrl: defaultResume?.fileUrl ?? "",
          });

          setEmployeeForm(loadedEmployeeForm);
          setSkillsInput("");
          setCurrentStep(1);
        }
      } catch (draftError) {
        console.error("LOAD APPLICATION DRAFT ERROR:", draftError);

        if (!active) return;

        // A 409 means an application already exists.
        if (isConflictError(draftError)) {
          setAlreadyApplied(true);
          clearDraft();
          return;
        }

        setApplicationCheckError(
          "Your saved draft could not be loaded. Please retry before continuing.",
        );
      } finally {
        if (active) {
          setDraftLoaded(true);
        }
      }
    }

    void loadApplicationData();

    return () => {
      active = false;
    };
  }, [
    jobId,
    fetchMyApplications,
    fetchDraft,
    clearDraft,
    employeeId,
    loadAttempt,
  ]);

  // ==========================================
  // DEBOUNCED DRAFT AUTOSAVE
  // ==========================================

  const draftReady = Boolean(
    employeeId &&
    applicationCheckLoaded &&
    profileLoaded &&
    draftLoaded &&
    !applicationCheckError &&
    !alreadyApplied &&
    !submitted,
  );

  // Serialize the same payload used by Continue. The string is a stable
  // effect dependency even when unrelated store flags change.
  const draftSnapshot = JSON.stringify(getDraftPayload(currentStep));

  useEffect(() => {
    if (
      !draftReady ||
      formBusy ||
      confirmSubmit ||
      submissionSucceededRef.current
    )
      return;

    if (lastRequestedDraftRef.current === null) {
      // Do not write an untouched restored or newly loaded form.
      lastRequestedDraftRef.current = draftSnapshot;
      return;
    }

    if (lastRequestedDraftRef.current === draftSnapshot) return;

    const timer = window.setTimeout(() => {
      const auth = useAuthStore.getState();
      if (
        !mountedRef.current ||
        submissionSucceededRef.current ||
        operationRef.current ||
        !auth.isAuthenticated ||
        auth.user?.role !== "EMPLOYEE" ||
        auth.user.id !== employeeId
      )
        return;

      const payload = JSON.parse(draftSnapshot) as SaveApplicationDraftPayload;

      // Track enqueued snapshots, not just completed writes: reverting to
      // an earlier value while a save is pending must also enqueue a save.
      lastRequestedDraftRef.current = draftSnapshot;
      void saveDraft(jobId, payload)
        .then(() => {
          if (
            !mountedRef.current ||
            submissionSucceededRef.current ||
            useAuthStore.getState().user?.id !== employeeId
          )
            return;
          setAutoSaveError("");
        })
        .catch((saveError: unknown) => {
          if (
            !mountedRef.current ||
            submissionSucceededRef.current ||
            useAuthStore.getState().user?.id !== employeeId
          )
            return;
          if (isConflictError(saveError)) {
            setAlreadyApplied(true);
            clearDraft();
            return;
          }
          setAutoSaveError(
            "Autosave failed. Continue will retry saving your progress.",
          );
        });
    }, APPLICATION_DRAFT_AUTOSAVE_DELAY);

    return () => window.clearTimeout(timer);
  }, [
    draftReady,
    draftSnapshot,
    formBusy,
    confirmSubmit,
    employeeId,
    jobId,
    saveDraft,
    clearDraft,
  ]);

  // ==========================================
  // UPDATE FORM
  // ==========================================

  function updateForm(field: "coverLetter" | "resumeUrl", value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
    clearError();
  }

  function updateEmployee<K extends keyof EmployeeForm>(
    field: K,
    value: EmployeeForm[K],
  ) {
    setEmployeeForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setMessage("");
    clearError();
  }

  function updateEducation(
    index: number,
    field: keyof EducationItem,
    value: string,
  ) {
    setEmployeeForm((previous) => ({
      ...previous,

      education: previous.education.map((item, i) =>
        i === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function updateExperience(
    index: number,
    field: keyof ExperienceItem,
    value: string | boolean,
  ) {
    setEmployeeForm((previous) => ({
      ...previous,

      experience: previous.experience.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]: value,
              ...(field === "currentlyWorking" && value === true
                ? { endDate: "" }
                : {}),
            }
          : item,
      ),
    }));
  }

  // ==========================================
  // APPLICATION-ONLY RESUME UPLOAD
  // ==========================================

  async function handleResumeUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || !employeeId || formBusy || operationRef.current) return;

    const validationError = validateApplicationResume(file);

    if (validationError) {
      setMessage(validationError);
      toast.error(validationError);
      return;
    }

    operationRef.current = true;

    try {
      setUploadingResume(true);
      setMessage("");
      clearError();

      const uploaded = await uploadApplicationResume(
        file.type
          ? file
          : new File([file], file.name, { type: APPLICATION_RESUME_MIME_TYPE }),
      );

      if (
        !uploaded?.id ||
        !uploaded.fileUrl ||
        !isApplicationUpload(uploaded.fileUrl)
      ) {
        throw new Error("Upload response did not contain a resume file URL.");
      }

      if (!isCurrentEmployee()) return;

      const newResume: ApplicationResume = {
        id: uploaded.id,
        title: uploaded.title || file.name,
        fileUrl: uploaded.fileUrl,
        isDefault: false,
      };

      setApplicationResume(newResume);
      setResumeSource("upload");
      setGeneratedFingerprint(null);
      updateForm("resumeUrl", newResume.fileUrl);

      setMessage("Resume uploaded and selected.");
      toast.success("PDF uploaded and attached.");
    } catch (uploadError) {
      if (!isCurrentEmployee()) return;

      const apiError = uploadError as {
        response?: {
          data?: {
            message?: string;
          };
        };
        message?: string;
      };

      const uploadMessage =
        apiError.response?.data?.message ||
        apiError.message ||
        "Resume upload failed. Please try again.";
      setMessage(uploadMessage);
      toast.error(uploadMessage);
    } finally {
      operationRef.current = false;
      setUploadingResume(false);
    }
  }

  function handleResumeSelection(value: string) {
    if (formBusy || operationRef.current) return;

    // Removing an application-only attachment only clears this form.
    // Never delete a profile resume or a file used by a submitted application.
    if (!value && applicationResume?.fileUrl === selectedResumeUrl) {
      setApplicationResume(null);
      setResumeSource(null);
      setGeneratedFingerprint(null);
    }

    updateForm("resumeUrl", value);
  }

  // ==========================================
  // VALIDATION
  // ==========================================

  function validateCoverLetter(): boolean {
    const value =
      typeof form.coverLetter === "string" ? form.coverLetter.trim() : "";

    const validationError = getCoverLetterError(value);
    if (validationError) {
      setMessage(validationError);
      return false;
    }

    return true;
  }

  function validateResume(): boolean {
    if (
      selectedResumeUrl &&
      !availableResumes.some((resume) => resume.fileUrl === selectedResumeUrl)
    ) {
      setMessage(
        "Please select an available PDF resume or clear your selection.",
      );
      return false;
    }

    if (generatedResumeIsStale) {
      setMessage(
        "Your CV information or template has changed. Generate a new PDF or select another resume.",
      );
      return false;
    }

    return true;
  }

  function validateCurrentStep(): boolean {
    if (currentStep === 4) {
      return validateCoverLetter() && validateResume();
    }

    return true;
  }

  function validateCompleteForm(): boolean {
    if (!validateCoverLetter() || !validateResume()) {
      setCurrentStep(4);
      return false;
    }

    return true;
  }

  // ==========================================
  // NAVIGATION
  // ==========================================

  async function handleNext() {
    if (
      alreadyApplied ||
      formBusy ||
      operationRef.current ||
      currentStep >= 5
    ) {
      return;
    }

    if (!validateCurrentStep()) {
      return;
    }

    const nextStep = getNextApplicationStep(currentStep);

    operationRef.current = true;

    try {
      setSavingStep(true);
      setMessage("");
      clearError();

      const nextEmployeeForm =
        currentStep === 2
          ? {
              ...employeeForm,
              skills: mergeSkills(employeeForm.skills, skillsInput),
            }
          : employeeForm;

      const nextSkillsInput = currentStep === 2 ? "" : skillsInput;

      const payload = getDraftPayload(
        nextStep,
        nextEmployeeForm,
        nextSkillsInput,
      );
      await saveDraft(jobId, payload);
      if (!isCurrentEmployee()) return;
      lastRequestedDraftRef.current = JSON.stringify(payload);
      setAutoSaveError("");

      if (currentStep === 2) {
        setEmployeeForm(nextEmployeeForm);
        setSkillsInput(nextSkillsInput);
      }

      setCurrentStep(nextStep);

      setMessage(`Step ${currentStep} completed and draft saved.`);
    } catch (saveError) {
      if (!isCurrentEmployee()) return;

      if (isConflictError(saveError)) {
        setAlreadyApplied(true);
        clearDraft();
        return;
      }

      const apiError = saveError as {
        response?: {
          data?: {
            message?: string;
          };
        };
        message?: string;
      };

      setMessage(
        apiError.response?.data?.message ||
          apiError.message ||
          "Draft could not be saved. Please try again.",
      );
    } finally {
      operationRef.current = false;
      setSavingStep(false);
    }
  }

  function handlePrevious() {
    if (alreadyApplied || formBusy || operationRef.current) {
      return;
    }

    setConfirmSubmit(false);
    setCurrentStep(getPreviousApplicationStep);

    setMessage("");
    clearError();
  }

  // ==========================================
  // SKILLS
  // ==========================================

  function addSkill() {
    if (formBusy || operationRef.current) return;
    updateEmployee("skills", mergeSkills(employeeForm.skills, skillsInput));

    setSkillsInput("");
  }

  function removeSkill(skill: string) {
    updateEmployee(
      "skills",
      employeeForm.skills.filter((item) => item !== skill),
    );
  }

  // ==========================================
  // SUBMIT APPLICATION
  // ==========================================

  async function handleSubmit() {
    if (
      alreadyApplied ||
      formBusy ||
      operationRef.current ||
      submitted ||
      !employeeId ||
      currentStep !== 5 ||
      !isCurrentEmployee()
    )
      return;

    if (hasExistingApplication()) {
      setAlreadyApplied(true);
      return;
    }

    if (!validateCompleteForm()) return;

    operationRef.current = true;
    setConfirmSubmit(false);
    setFinalSubmitting(true);

    try {
      clearError();
      setMessage("");

      const resumeUrl =
        typeof form.resumeUrl === "string" ? form.resumeUrl.trim() : "";

      await createApplication({
        jobId,

        coverLetter:
          typeof form.coverLetter === "string" ? form.coverLetter.trim() : "",

        ...(resumeUrl ? { resumeUrl } : {}),
      });

      if (!isCurrentEmployee()) return;

      // The store clears this job's draft after success and retains the submitted
      // application for duplicate protection. Do not reset the entire store.
      submissionSucceededRef.current = true;
      setSubmitted(true);
      lastRequestedDraftRef.current = null;

      // Reset ephemeral wizard data, not persisted profile or resume records.
      setForm({ ...initialForm });
      setEmployee(null);
      setEmployeeForm({
        ...initialEmployeeForm,
        skills: [],
        education: [],
        experience: [],
      });
      setSkillsInput("");
      setCurrentStep(1);
      setApplicationResume(null);
      setResumeSource(null);
      setGeneratedFingerprint(null);
      setSelectedCVTemplate(DEFAULT_CV_TEMPLATE);
      setConfirmSubmit(false);
      setAutoSaveError("");
      setMessage("");
      if (resumeInputRef.current) resumeInputRef.current.value = "";
      clearError();
      toast.success("Application submitted successfully!");
    } catch (err) {
      if (!isCurrentEmployee()) return;

      if (isConflictError(err)) {
        setAlreadyApplied(true);
        clearDraft();
        setMessage("");
        return;
      }

      const apiError = err as {
        response?: {
          data?: {
            message?: string;
          };
        };
        message?: string;
      };

      setMessage(
        apiError.response?.data?.message ||
          apiError.message ||
          "Application submission failed. Please try again.",
      );
    } finally {
      operationRef.current = false;
      setFinalSubmitting(false);
    }
  }

  // ==========================================
  // RETRY APPLICATION CHECK
  // ==========================================

  function handleRetryApplicationCheck() {
    setApplicationCheckLoaded(false);
    setApplicationCheckError("");
    setLoadAttempt((attempt) => attempt + 1);
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (!applicationCheckLoaded || !draftLoaded || !profileLoaded) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <Loader2 size={32} className="mx-auto animate-spin text-indigo-600" />

        <p className="mt-3 text-sm text-gray-500">
          Checking application status...
        </p>
      </div>
    );
  }

  // ==========================================
  // APPLICATION CHECK ERROR
  // ==========================================

  if (applicationCheckError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50">
          <AlertCircle size={28} className="text-red-600" />
        </div>

        <h2 className="mt-4 text-xl font-bold text-gray-900">
          Unable to Verify Application
        </h2>

        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-gray-600">
          {applicationCheckError}
        </p>

        <button
          type="button"
          onClick={handleRetryApplicationCheck}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ==========================================
  // ALREADY APPLIED STATE
  // ==========================================

  if (alreadyApplied && !submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2
            size={44}
            className="text-emerald-600"
            strokeWidth={1.8}
          />
        </div>

        <span className="mt-6 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Already Applied
        </span>

        <h2 className="mt-4 text-2xl font-bold tracking-tight text-gray-900">
          You Have Already Applied!
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-gray-600">
          You have already submitted an application for{" "}
          <span className="font-semibold text-gray-900">{jobTitle}</span>. You
          cannot submit another application for the same job.
        </p>

        <p className="mt-2 text-sm text-gray-500">
          You can check your application status from your applications
          dashboard.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <ArrowLeft size={17} />
            Go Back
          </button>

          <button
            type="button"
            onClick={() => router.push("/dashboard/employee/applications")}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <FileText size={17} />
            My Applications
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // SUCCESS POPUP
  // ==========================================

  if (submitted) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Application submitted"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
      >
        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-7 text-center shadow-2xl sm:p-9">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2
              size={44}
              className="text-emerald-600"
              strokeWidth={1.8}
            />
          </div>

          <div className="mt-6">
            <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              Application Successful
            </span>

            <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
              Application Submitted!
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Your application for{" "}
              <span className="font-semibold text-slate-900">{jobTitle}</span>{" "}
              has been submitted successfully.
            </p>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Your application is now available to the employer. You can
              continue exploring more opportunities on KajPabo.
            </p>
          </div>

          <div className="mt-8">
            <button
              type="button"
              onClick={() => router.push("/dashboard/employee/applications")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
            >
              <ArrowLeft size={18} />
              My Applications
            </button>
          </div>

          <p className="mt-5 text-xs text-gray-400">
            Thank you for choosing KajPabo.
          </p>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN FORM
  // ==========================================

  return (
    <div className="mx-auto max-w-7xl">
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
        {/* HEADER */}

        <div className="mb-7 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              Apply for {jobTitle}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Add any optional profile details, write your cover letter, and
              submit your application.
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              savingStep || savingDraft
                ? "bg-amber-100 text-amber-700"
                : "bg-blue-100 text-blue-700"
            }`}
          >
            {generatingCV
              ? "Generating CV..."
              : savingStep || savingDraft
                ? "Saving..."
                : autoSaveError
                  ? "Draft not saved"
                  : "Autosave enabled"}
          </span>
        </div>

        <ApplicationStepper currentStep={currentStep} />

        {/* ================================== */}
        {/* STEP 1: PERSONAL INFORMATION */}
        {/* ================================== */}

        {currentStep === 1 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Personal Information
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Check your account details and complete your personal profile.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name
                </label>

                <input
                  value={employee?.name ?? ""}
                  readOnly
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Email
                </label>

                <input
                  value={employee?.email ?? ""}
                  readOnly
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Phone
                </label>

                <input
                  value={employee?.phone ?? ""}
                  readOnly
                  className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Date of Birth
                </label>

                <input
                  type="date"
                  value={employeeForm.dateOfBirth}
                  onChange={(e) =>
                    updateEmployee("dateOfBirth", e.target.value)
                  }
                  disabled={formBusy}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  District (Optional)
                </label>

                <input
                  value={employeeForm.district}
                  onChange={(e) => updateEmployee("district", e.target.value)}
                  disabled={formBusy}
                  placeholder="Your district"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Address (Optional)
                </label>

                <input
                  value={employeeForm.address}
                  onChange={(e) => updateEmployee("address", e.target.value)}
                  disabled={formBusy}
                  placeholder="Your full address"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* ================================== */}
        {/* STEP 2: PROFESSIONAL INFORMATION */}
        {/* ================================== */}

        {currentStep === 2 && (
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">
                Professional Information
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Describe your professional background and skills.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Professional Headline (Optional)
              </label>

              <input
                value={employeeForm.headline}
                onChange={(e) => updateEmployee("headline", e.target.value)}
                disabled={formBusy}
                placeholder="e.g. Full Stack Developer"
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Professional Summary (Optional)
              </label>

              <textarea
                value={employeeForm.summary}
                onChange={(e) => updateEmployee("summary", e.target.value)}
                disabled={formBusy}
                rows={5}
                placeholder="Describe your experience, strengths and career goals..."
                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Skills (Optional)
              </label>

              <div className="flex gap-2">
                <input
                  value={skillsInput}
                  onChange={(e) => setSkillsInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSkill();
                    }
                  }}
                  disabled={formBusy}
                  placeholder="Add skills separated by commas"
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />

                <button
                  type="button"
                  onClick={addSkill}
                  disabled={formBusy || !skillsInput.trim()}
                  className="rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Add
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {employeeForm.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-sm text-blue-700"
                  >
                    {skill}

                    <button
                      type="button"
                      onClick={() => removeSkill(skill)}
                      disabled={formBusy}
                      aria-label={`Remove ${skill}`}
                      className="font-bold text-blue-700 hover:text-red-600"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Portfolio URL
                </label>

                <input
                  type="url"
                  value={employeeForm.portfolioUrl}
                  onChange={(e) =>
                    updateEmployee("portfolioUrl", e.target.value)
                  }
                  disabled={formBusy}
                  placeholder="https://yourportfolio.com"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Availability
                </label>

                <select
                  value={employeeForm.availability}
                  onChange={(e) =>
                    updateEmployee("availability", e.target.value)
                  }
                  disabled={formBusy}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                >
                  <option value="">Select availability</option>
                  <option value="AVAILABLE">Available</option>
                  <option value="NOT_AVAILABLE">Not Available</option>
                  <option value="OPEN_TO_WORK">Open to Work</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="FULL_TIME">Full Time</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* ================================== */}
        {/* STEP 3: EDUCATION AND EXPERIENCE */}
        {/* ================================== */}

        {currentStep === 3 && (
          <div className="space-y-8">
            {/* EDUCATION */}

            <section className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Education
                  </h3>

                  <p className="text-sm text-gray-500">
                    Add your academic qualifications.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateEmployee("education", [
                      ...employeeForm.education,
                      { ...emptyEducation },
                    ])
                  }
                  disabled={formBusy}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>

              {employeeForm.education.length === 0 && (
                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  No education added. You can add your education details here.
                </p>
              )}

              {employeeForm.education.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-800">
                      Education #{index + 1}
                    </h4>

                    <button
                      type="button"
                      onClick={() =>
                        updateEmployee(
                          "education",
                          employeeForm.education.filter((_, i) => i !== index),
                        )
                      }
                      disabled={formBusy}
                      className="text-red-600 hover:text-red-700"
                      aria-label="Remove education"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["institution", "Institution"],
                        ["degree", "Degree"],
                        ["fieldOfStudy", "Field of Study"],
                        ["startYear", "Start Year"],
                        ["endYear", "End Year"],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          {label}
                        </label>

                        <input
                          value={item[field]}
                          onChange={(e) =>
                            updateEducation(index, field, e.target.value)
                          }
                          disabled={formBusy}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                        />
                      </div>
                    ))}
                  </div>

                  <textarea
                    value={item.description}
                    onChange={(e) =>
                      updateEducation(index, "description", e.target.value)
                    }
                    disabled={formBusy}
                    rows={2}
                    placeholder="Education description"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </section>

            {/* WORK EXPERIENCE */}

            <section className="space-y-4 border-t border-gray-100 pt-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Work Experience
                  </h3>

                  <p className="text-sm text-gray-500">
                    Add your previous or current work experience.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    updateEmployee("experience", [
                      ...employeeForm.experience,
                      { ...emptyExperience },
                    ])
                  }
                  disabled={formBusy}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
                >
                  <Plus size={16} />
                  Add
                </button>
              </div>

              {employeeForm.experience.length === 0 && (
                <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                  No work experience added. You can leave this section empty.
                </p>
              )}

              {employeeForm.experience.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-xl border border-gray-200 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-gray-800">
                      Experience #{index + 1}
                    </h4>

                    <button
                      type="button"
                      onClick={() =>
                        updateEmployee(
                          "experience",
                          employeeForm.experience.filter((_, i) => i !== index),
                        )
                      }
                      disabled={formBusy}
                      className="text-red-600 hover:text-red-700"
                      aria-label="Remove experience"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(
                      [
                        ["company", "Company"],
                        ["position", "Position"],
                        ["employmentType", "Employment Type"],
                        ["location", "Location"],
                        ["startDate", "Start Date"],
                        ["endDate", "End Date"],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="mb-1 block text-sm font-medium text-gray-700">
                          {label}
                        </label>

                        <input
                          type={
                            field === "startDate" || field === "endDate"
                              ? "date"
                              : "text"
                          }
                          value={item[field]}
                          onChange={(e) =>
                            updateExperience(index, field, e.target.value)
                          }
                          disabled={
                            formBusy ||
                            (field === "endDate" && item.currentlyWorking)
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                        />
                      </div>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    <input
                      type="checkbox"
                      checked={item.currentlyWorking}
                      onChange={(e) =>
                        updateExperience(
                          index,
                          "currentlyWorking",
                          e.target.checked,
                        )
                      }
                      disabled={formBusy}
                      className="h-4 w-4 accent-blue-600"
                    />
                    I currently work here
                  </label>

                  <textarea
                    value={item.description}
                    onChange={(e) =>
                      updateExperience(index, "description", e.target.value)
                    }
                    disabled={formBusy}
                    rows={3}
                    placeholder="Describe your responsibilities and achievements..."
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </section>
          </div>
        )}

        {/* ================================== */}
        {/* STEP 4: RESUME AND COVER LETTER */}
        {/* ================================== */}

        {currentStep === 4 && (
          <div className="space-y-7">
            <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold text-slate-900">
                    Resume / CV
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    Optional
                  </span>
                </div>
                <p className="mt-1 text-sm leading-6 text-slate-500">
                  Attach a PDF resume, create a CV from your details, or
                  continue without one.
                </p>
              </div>

              <ResumeSelector
                resumes={availableResumes}
                value={selectedResumeUrl}
                onChange={handleResumeSelection}
                disabled={formBusy}
              />

              {generatedResumeIsStale && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
                >
                  <AlertCircle
                    size={18}
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <p>
                    Your application details changed after generating this CV.
                    Create a new PDF or select another resume before continuing.
                  </p>
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => resumeInputRef.current?.click()}
                  disabled={formBusy}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploadingResume ? (
                    <Loader2
                      size={18}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Upload size={18} aria-hidden="true" />
                  )}
                  {uploadingResume ? "Uploading PDF..." : "Upload New PDF"}
                </button>
                <ApplicationCVSelector
                  content={applicationCVContent}
                  jobTitle={jobTitle}
                  template={selectedCVTemplate}
                  onAttach={handleGeneratedCVAttach}
                  onGeneratingChange={handleGeneratingChange}
                  disabled={
                    submitting ||
                    savingStep ||
                    uploadingResume ||
                    finalSubmitting
                  }
                />
              </div>
              <input
                ref={resumeInputRef}
                type="file"
                accept={APPLICATION_RESUME_ACCEPT}
                onChange={handleResumeUpload}
                disabled={formBusy}
                className="hidden"
              />
              <p className="mt-3 text-xs leading-5 text-slate-500">
                PDF only, maximum 5 MB. Uploads and generated CVs are for this
                application and do not change your saved profile resumes.
              </p>
              {selectedResumeUrl && (
                <button
                  type="button"
                  disabled={formBusy}
                  onClick={() => handleResumeSelection("")}
                  className="mt-3 text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-800 hover:underline disabled:opacity-50"
                >
                  Continue without a resume
                </button>
              )}
            </section>

            <section className="border-t border-gray-100 pt-6">
              <label
                htmlFor="coverLetter"
                className="mb-2 block text-sm font-semibold text-gray-800"
              >
                Cover Letter *
              </label>

              <textarea
                id="coverLetter"
                value={
                  typeof form.coverLetter === "string" ? form.coverLetter : ""
                }
                onChange={(e) => updateForm("coverLetter", e.target.value)}
                rows={8}
                maxLength={MAX_COVER_LETTER_LENGTH}
                disabled={formBusy}
                placeholder="Introduce yourself and explain why you are suitable for this position..."
                className="w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <div className="mt-2 flex justify-between text-xs text-gray-500">
                <span>Minimum {MIN_COVER_LETTER_LENGTH} characters</span>

                <span>
                  {typeof form.coverLetter === "string"
                    ? form.coverLetter.length
                    : 0}
                  /{MAX_COVER_LETTER_LENGTH}
                </span>
              </div>
            </section>
          </div>
        )}

        {/* ================================== */}
        {/* STEP 5: REVIEW */}
        {/* ================================== */}

        {currentStep === 5 && (
          <ApplicationReview
            jobTitle={jobTitle}
            coverLetter={
              typeof form.coverLetter === "string" ? form.coverLetter : ""
            }
            resumeUrl={typeof form.resumeUrl === "string" ? form.resumeUrl : ""}
            employee={employee}
            profile={employeeForm}
          />
        )}

        {/* ================================== */}
        {/* MESSAGE / ERROR */}
        {/* ================================== */}

        {(message || autoSaveError || error) && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
          >
            {autoSaveError || message || error}
          </div>
        )}

        {/* ================================== */}
        {/* NAVIGATION BUTTONS */}
        {/* ================================== */}

        {currentStep === 5 && confirmSubmit && (
          <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
            <h3 className="font-semibold text-slate-900">
              Submit your application?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Please review your cover letter and any attached resume. You
              cannot submit a second application for this job.
            </p>
            <div className="mt-4 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmSubmit(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={formBusy}
                onClick={() => void handleSubmit()}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirm Submission
              </button>
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-5">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={currentStep === 1 || formBusy}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          {currentStep < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={formBusy}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingStep ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : generatingCV ? (
                "Generating CV..."
              ) : (
                "Continue"
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (validateCompleteForm()) setConfirmSubmit(true);
              }}
              disabled={formBusy || confirmSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting || finalSubmitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Application
                  <CheckCircle2 size={17} />
                </>
              )}
            </button>
          )}
        </div>

        <p className="mt-4 text-center text-xs text-gray-400">
          Draft changes are autosaved after a short pause. Continue also saves
          your progress.
        </p>
      </div>
    </div>
  );
}
