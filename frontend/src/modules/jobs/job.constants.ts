import type {
  EmploymentType,
  JobEmploymentType,
  JobSearchEmploymentType,
  JobWorkMode,
  JobStatus,
  JobPostingStep,
  JobFormData,
  JobEducation,
  JobExperience,
  JobEducationEntry,
  JobExperienceEntry,
  JobSearchParams,
  Job,
} from "./job.types";

export const JOB_PAGE_SIZE = 10;
export const DEFAULT_SALARY_CURRENCY = "BDT";
export const JOB_LOCALE = "en-BD";
export const JOB_TIME_ZONE = "Asia/Dhaka";
export const MAX_VISIBLE_JOB_SKILLS = 4;

// Modern options exclude REMOTE: that is a work mode, not a contract type.
export const JOB_EMPLOYMENT_TYPES: {
  value: JobEmploymentType;
  label: string;
}[] = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "FREELANCE", label: "Freelance" },
  { value: "TEMPORARY", label: "Temporary" },
];
export const JOB_WORK_MODES: { value: JobWorkMode; label: string }[] = [
  { value: "ONSITE", label: "On-site" },
  { value: "REMOTE", label: "Remote" },
  { value: "HYBRID", label: "Hybrid" },
];

// Preserve existing consumers until their UI is migrated.
export const EMPLOYMENT_TYPES: { value: EmploymentType; label: string }[] = [
  { value: "FULL_TIME", label: "Full Time" },
  { value: "PART_TIME", label: "Part Time" },
  { value: "CONTRACT", label: "Contract" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "REMOTE", label: "Remote" },
  { value: "FREELANCE", label: "Freelance" },
];
export const JOB_STATUSES: { value: JobStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING", label: "Pending Review" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Rejected" },
  { value: "CLOSED", label: "Closed" },
  { value: "EXPIRED", label: "Expired" },
];

export function isValidEmploymentType(value: unknown): value is EmploymentType {
  return (
    typeof value === "string" &&
    EMPLOYMENT_TYPES.some((item) => item.value === value)
  );
}
export function isValidJobEmploymentType(
  value: unknown,
): value is JobEmploymentType {
  return (
    typeof value === "string" &&
    JOB_EMPLOYMENT_TYPES.some((item) => item.value === value)
  );
}
export function isValidJobWorkMode(value: unknown): value is JobWorkMode {
  return (
    typeof value === "string" &&
    JOB_WORK_MODES.some((item) => item.value === value)
  );
}
export function parseEmploymentType(
  value: unknown,
): EmploymentType | undefined {
  const type = typeof value === "string" ? value.trim().toUpperCase() : "";
  return isValidEmploymentType(type) ? type : undefined;
}
export function parseJobEmploymentType(
  value: unknown,
): JobEmploymentType | undefined {
  const type = typeof value === "string" ? value.trim().toUpperCase() : "";
  return isValidJobEmploymentType(type) ? type : undefined;
}
export function parseJobSearchEmploymentType(
  value: unknown,
): JobSearchEmploymentType | undefined {
  return parseJobEmploymentType(value) ?? parseEmploymentType(value);
}
export function parseJobWorkMode(value: unknown): JobWorkMode | undefined {
  const mode = typeof value === "string" ? value.trim().toUpperCase() : "";
  return isValidJobWorkMode(mode) ? mode : undefined;
}
export function normalizeJobEmploymentTypes(
  value: unknown,
): JobEmploymentType[] {
  if (!Array.isArray(value)) return [];
  return [
    ...new Set(
      value
        .map(parseJobEmploymentType)
        .filter((item): item is JobEmploymentType => item !== undefined),
    ),
  ];
}
export function getJobEmploymentTypes(
  job: Pick<Job, "employmentType" | "employmentTypes">,
): JobEmploymentType[] {
  const types = normalizeJobEmploymentTypes(job.employmentTypes);
  if (types.length) return types;
  const legacy = parseJobEmploymentType(job.employmentType);
  return legacy ? [legacy] : [];
}
export function getJobWorkMode(
  job: Pick<Job, "employmentType" | "workMode">,
): JobWorkMode | null {
  return (
    parseJobWorkMode(job.workMode) ??
    (job.employmentType === "REMOTE" ? "REMOTE" : null)
  );
}
export function isValidJobStatus(value: unknown): value is JobStatus {
  return (
    typeof value === "string" &&
    JOB_STATUSES.some((item) => item.value === value)
  );
}

export const BANGLADESH_DISTRICTS = [
  "Bagerhat",
  "Bandarban",
  "Barguna",
  "Barishal",
  "Bhola",
  "Bogura",
  "Brahmanbaria",
  "Chandpur",
  "Chapainawabganj",
  "Chattogram",
  "Chuadanga",
  "Cox's Bazar",
  "Cumilla",
  "Dhaka",
  "Dinajpur",
  "Faridpur",
  "Feni",
  "Gaibandha",
  "Gazipur",
  "Gopalganj",
  "Habiganj",
  "Jamalpur",
  "Jashore",
  "Jhalokati",
  "Jhenaidah",
  "Joypurhat",
  "Khagrachhari",
  "Khulna",
  "Kishoreganj",
  "Kurigram",
  "Kushtia",
  "Lakshmipur",
  "Lalmonirhat",
  "Madaripur",
  "Magura",
  "Manikganj",
  "Maulvibazar",
  "Meherpur",
  "Munshiganj",
  "Mymensingh",
  "Naogaon",
  "Narail",
  "Narayanganj",
  "Narsingdi",
  "Natore",
  "Netrokona",
  "Nilphamari",
  "Noakhali",
  "Pabna",
  "Panchagarh",
  "Patuakhali",
  "Pirojpur",
  "Rajbari",
  "Rajshahi",
  "Rangamati",
  "Rangpur",
  "Satkhira",
  "Shariatpur",
  "Sherpur",
  "Sirajganj",
  "Sunamganj",
  "Sylhet",
  "Tangail",
  "Thakurgaon",
] as const;
export type BangladeshDistrict = (typeof BANGLADESH_DISTRICTS)[number];
export function isValidDistrict(value: unknown): value is BangladeshDistrict {
  return (
    typeof value === "string" &&
    BANGLADESH_DISTRICTS.some((district) => district === value)
  );
}

export const DEFAULT_JOB_FILTERS: JobSearchParams = {
  page: 1,
  limit: JOB_PAGE_SIZE,
};
export function createDefaultJobFilters(): JobSearchParams {
  return { ...DEFAULT_JOB_FILTERS };
}
export const TOTAL_JOB_POSTING_STEPS = 5;
export const REQUIRED_JOB_POSTING_STEPS = 4;

export interface JobPostingStepOption {
  id: JobPostingStep;
  title: string;
  shortTitle: string;
  description: string;
}

// ==========================================
// JOB POSTING STEPS
// ==========================================

export const JOB_POSTING_STEPS: JobPostingStepOption[] = [
  {
    id: 1,
    title: "Basic Information",
    shortTitle: "Basic Info",
    description: "Enter job title, company, category and vacancy details.",
  },
  {
    id: 2,
    title: "Education & Experience",
    shortTitle: "Qualifications",
    description:
      "Specify educational qualifications and experience requirements.",
  },
  {
    id: 3,
    title: "Salary & Deadline",
    shortTitle: "Salary",
    description: "Set salary range and application deadline.",
  },
  {
    id: 4,
    title: "Skills, Requirements & Benefits",
    shortTitle: "Requirements",
    description: "Add required skills, job requirements and employee benefits.",
  },
  {
    id: 5,
    title: "Review & Submit",
    shortTitle: "Review",
    description: "Review all job information before submitting for approval.",
  },
];

// ==========================================
// JOB VALIDATION LIMITS
// ==========================================

export const JOB_VALIDATION_LIMITS = {
  // Job title

  MIN_TITLE_LENGTH: 5,
  MAX_TITLE_LENGTH: 180,

  // Job description

  MIN_DESCRIPTION_LENGTH: 30,
  MAX_DESCRIPTION_LENGTH: 20000,

  // Vacancies

  MIN_VACANCIES: 1,
  MAX_VACANCIES: 10000,

  // Skills

  MAX_SKILLS: 20,
  MAX_SKILL_LENGTH: 50,

  // Requirements

  MAX_REQUIREMENTS: 20,
  MAX_REQUIREMENT_LENGTH: 200,

  // Benefits

  MAX_BENEFITS: 20,
  MAX_BENEFIT_LENGTH: 200,
} as const;

// ==========================================
// DEFAULT JOB EDUCATION
// ==========================================

export const DEFAULT_JOB_EDUCATION: JobEducation = {
  degree: "",

  institution: "",

  fieldOfStudy: "",

  passingYear: "",
};

// ==========================================
// CREATE EMPTY EDUCATION ITEM
// ==========================================

export function createEmptyJobEducation(): JobEducation {
  return {
    ...DEFAULT_JOB_EDUCATION,
  };
}

// ==========================================
// DEFAULT JOB EXPERIENCE
// ==========================================

export const DEFAULT_JOB_EXPERIENCE: JobExperience = {
  jobTitle: "",

  companyName: "",

  employmentType: "FULL_TIME",

  startDate: "",

  endDate: null,

  currentlyWorking: false,

  description: "",
};

// ==========================================
// CREATE EMPTY EXPERIENCE ITEM
// ==========================================

export function createEmptyJobExperience(): JobExperience {
  return {
    ...DEFAULT_JOB_EXPERIENCE,
  };
}

// ==========================================
// DEFAULT JOB FORM DATA
// ==========================================

export const DEFAULT_JOB_FORM_DATA: JobFormData = {
  // ========================================
  // STEP 1: BASIC INFORMATION
  // ========================================

  title: "",

  description: "",

  category: "",

  companyId: "",

  district: "",

  employmentType: "FULL_TIME",
  employmentTypes: [],
  workMode: "",

  vacancies: 1,

  // ========================================
  // STEP 2: EDUCATION & EXPERIENCE
  // ========================================

  education: [],

  experience: [],

  // ========================================
  // STEP 3: SALARY & DEADLINE
  // ========================================

  salaryMin: "",

  salaryMax: "",

  applicationDeadline: "",

  // ========================================
  // STEP 4: SKILLS & REQUIREMENTS
  // ========================================

  skills: [],

  requirements: [],

  benefits: [],
};

// ==========================================
// CREATE INITIAL JOB FORM DATA
// ==========================================

// Creates fresh form data without sharing arrays
// between multiple form instances.

export function createInitialJobFormData(): JobFormData {
  return {
    ...DEFAULT_JOB_FORM_DATA,
    employmentTypes: [],

    education: [],

    experience: [],

    skills: [],

    requirements: [],

    benefits: [],
  };
}

// ==========================================
// JOB POSTING STEP SUCCESS MESSAGES
// ==========================================

export const JOB_STEP_SUCCESS_MESSAGES: Record<JobPostingStep, string> = {
  1: "Basic information saved successfully.",

  2: "Education and experience saved successfully.",

  3: "Salary and deadline saved successfully.",

  4: "Skills, requirements and benefits saved successfully.",

  5: "Job submitted successfully for admin review.",
};

function normalizeCompletedSteps(completedSteps: number): number {
  return Number.isFinite(completedSteps)
    ? Math.min(
        REQUIRED_JOB_POSTING_STEPS,
        Math.max(0, Math.floor(completedSteps)),
      )
    : 0;
}
export function getNextJobPostingStep(completedSteps: number): JobPostingStep {
  const steps: JobPostingStep[] = [1, 2, 3, 4, 5];
  return steps[normalizeCompletedSteps(completedSteps)] ?? 5;
}
export function getJobPostingProgress(completedSteps: number): number {
  return Math.round(
    (normalizeCompletedSteps(completedSteps) / REQUIRED_JOB_POSTING_STEPS) *
      100,
  );
}
export function isJobPostingComplete(completedSteps: number): boolean {
  return (
    Number.isSafeInteger(completedSteps) &&
    completedSteps >= REQUIRED_JOB_POSTING_STEPS
  );
}

const salaryFormatter = new Intl.NumberFormat(JOB_LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const integerFormatter = new Intl.NumberFormat(JOB_LOCALE, {
  maximumFractionDigits: 0,
});
const jobDateFormatter = new Intl.DateTimeFormat(JOB_LOCALE, {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: JOB_TIME_ZONE,
});
export function normalizeSalary(value?: number | string | null): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string") {
    value = value.trim();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) return null;
  }
  const amount = Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
}
export function getSalaryCurrencySymbol(currency?: string | null): string {
  const normalized = currency?.trim().toUpperCase() || DEFAULT_SALARY_CURRENCY;
  const symbols: Record<string, string> = {
    BDT: "৳",
    USD: "$",
    EUR: "€",
    GBP: "£",
    INR: "₹",
  };
  return symbols[normalized] ?? `${normalized} `;
}
export function formatSalary(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
  currency: string | null | undefined = DEFAULT_SALARY_CURRENCY,
): string {
  const minimum = normalizeSalary(min);
  const maximum = normalizeSalary(max);
  const symbol = getSalaryCurrencySymbol(currency);
  const format = (amount: number) => symbol + salaryFormatter.format(amount);
  if (minimum === null && maximum === null) return "Negotiable";
  if (minimum !== null && maximum !== null) {
    if (minimum > maximum) return "Salary not specified";
    return minimum === maximum
      ? format(minimum)
      : `${format(minimum)} - ${format(maximum)}`;
  }
  if (minimum !== null) return `${format(minimum)}+`;
  return maximum !== null ? `Up to ${format(maximum)}` : "Negotiable";
}
export function formatEmploymentType(type: string): string {
  const normalized = type.trim().toUpperCase();
  return (
    JOB_EMPLOYMENT_TYPES.find((item) => item.value === normalized)?.label ??
    EMPLOYMENT_TYPES.find((item) => item.value === normalized)?.label ??
    (type.trim() || "Not specified")
  );
}
export function formatJobEmploymentTypes(types: unknown): string {
  return (
    normalizeJobEmploymentTypes(types).map(formatEmploymentType).join(", ") ||
    "Not specified"
  );
}
export function formatJobWorkMode(mode: unknown): string {
  return (
    JOB_WORK_MODES.find((item) => item.value === parseJobWorkMode(mode))
      ?.label ?? "Not specified"
  );
}
export function formatJobStatus(status: JobStatus): string {
  return JOB_STATUSES.find((item) => item.value === status)?.label ?? status;
}
export const JOB_STATUS_STYLES: Record<JobStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PENDING: "bg-amber-100 text-amber-700",
  PUBLISHED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-red-100 text-red-700",
  CLOSED: "bg-slate-100 text-slate-700",
  EXPIRED: "bg-orange-100 text-orange-700",
};
export const EMPLOYMENT_TYPE_STYLES: Record<JobSearchEmploymentType, string> = {
  FULL_TIME: "bg-blue-50 text-blue-700",
  PART_TIME: "bg-purple-50 text-purple-700",
  CONTRACT: "bg-orange-50 text-orange-700",
  INTERNSHIP: "bg-pink-50 text-pink-700",
  REMOTE: "bg-emerald-50 text-emerald-700",
  FREELANCE: "bg-indigo-50 text-indigo-700",
  TEMPORARY: "bg-amber-50 text-amber-700",
};
export function getJobStatusStyle(status: unknown): string {
  return isValidJobStatus(status)
    ? JOB_STATUS_STYLES[status]
    : "bg-slate-100 text-slate-700";
}
export function getEmploymentTypeStyle(type: unknown): string {
  const normalized = parseJobSearchEmploymentType(type);
  return normalized
    ? EMPLOYMENT_TYPE_STYLES[normalized]
    : "bg-slate-100 text-slate-700";
}
export function parseJobDate(value?: string | Date | null): Date | null {
  if (value == null || (typeof value === "string" && !value.trim()))
    return null;
  const parsed =
    value instanceof Date ? new Date(value.getTime()) : new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) return null;
  if (
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) &&
    parsed.toISOString().slice(0, 10) !== value.trim()
  )
    return null;
  return parsed;
}
export function formatJobDate(date?: string | Date | null): string {
  if (date == null || (typeof date === "string" && !date.trim()))
    return "Not specified";
  const parsed = parseJobDate(date);
  return parsed ? jobDateFormatter.format(parsed) : "Invalid date";
}
export function formatJobVacancies(vacancies?: number | null): string {
  if (
    typeof vacancies !== "number" ||
    !Number.isSafeInteger(vacancies) ||
    vacancies < 0
  )
    return "Not specified";
  return vacancies === 1
    ? "1 Vacancy"
    : `${integerFormatter.format(vacancies)} Vacancies`;
}
export function formatJobLocation(
  district?: string | null,
  employmentType?: EmploymentType | null,
  workMode?: JobWorkMode | null,
): string {
  // A caller using the modern mode can display remote work even with a company district.
  if (workMode === "REMOTE") return "Remote";
  return (
    district?.trim() ||
    (employmentType === "REMOTE" ? "Remote" : "Not specified")
  );
}
export function normalizeJobTextList(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const unique = new Map<string, string>();
  for (const value of values) {
    if (typeof value !== "string") continue;
    const text = value.trim();
    if (text && !unique.has(text.toLowerCase()))
      unique.set(text.toLowerCase(), text);
  }
  return [...unique.values()];
}
export const normalizeJobSkills = normalizeJobTextList;
export const normalizeJobRequirements = normalizeJobTextList;
export const normalizeJobBenefits = normalizeJobTextList;

export function formatJobEducation(
  education?: JobEducationEntry[] | string | null,
): string {
  if (typeof education === "string") return education.trim() || "Not specified";
  if (!Array.isArray(education)) return "Not specified";
  const entries = education
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (!item || typeof item !== "object") return "";
      return [
        item.degree,
        item.fieldOfStudy,
        item.institution,
        item.passingYear,
      ]
        .filter((value) => value != null && String(value).trim())
        .map((value) => String(value).trim())
        .join(" · ");
    })
    .filter(Boolean);
  return entries.join("\n") || "Not specified";
}
export function formatJobExperience(
  experience?: JobExperienceEntry[] | string | null,
): string {
  if (typeof experience === "string")
    return experience.trim() || "Not specified";
  if (!Array.isArray(experience)) return "Not specified";
  const entries = experience
    .map((item) => {
      if (typeof item === "string") return item.trim();
      if (!item || typeof item !== "object") return "";
      const duration = [
        item.startDate ? formatJobDate(item.startDate) : "",
        item.currentlyWorking
          ? "Present"
          : item.endDate
            ? formatJobDate(item.endDate)
            : "",
      ]
        .filter(Boolean)
        .join(" - ");
      return [
        item.jobTitle,
        item.companyName,
        item.employmentType ? formatEmploymentType(item.employmentType) : "",
        duration,
      ]
        .filter(Boolean)
        .join(" · ");
    })
    .filter(Boolean);
  return entries.join("\n") || "Not specified";
}
export function isApplicationDeadlinePassed(
  deadline?: string | Date | null,
  now = new Date(),
): boolean {
  if (deadline == null || (typeof deadline === "string" && !deadline.trim()))
    return false;
  const parsed = parseJobDate(deadline);
  return (
    !parsed || Number.isNaN(now.getTime()) || parsed.getTime() <= now.getTime()
  );
}
export function canApplyForJob(
  status: JobStatus,
  deadline?: string | Date | null,
): boolean {
  return status === "PUBLISHED" && !isApplicationDeadlinePassed(deadline);
}
export function canEditJob(status: JobStatus): boolean {
  return status === "DRAFT" || status === "REJECTED" || status === "PUBLISHED";
}
export function canSubmitJob(status: JobStatus): boolean {
  return status === "DRAFT" || status === "REJECTED";
}
export function canCloseJob(status: JobStatus): boolean {
  return status === "PUBLISHED" || status === "PENDING";
}
