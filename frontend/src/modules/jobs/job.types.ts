// Legacy scalar remains available until all job consumers use the new fields.
export type EmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP"
  | "REMOTE"
  | "FREELANCE";

export type JobEmploymentType = Exclude<EmploymentType, "REMOTE"> | "TEMPORARY";
export type JobWorkMode = "ONSITE" | "REMOTE" | "HYBRID";
export type JobSearchEmploymentType = EmploymentType | JobEmploymentType;

export type JobStatus =
  | "DRAFT"
  | "PENDING"
  | "PUBLISHED"
  | "REJECTED"
  | "CLOSED"
  | "EXPIRED";
export type JobPostingStep = 1 | 2 | 3 | 4 | 5;
export type JobPostingDataStep = Exclude<JobPostingStep, 5>;
export type JobSalaryAmount = number | string | null;
export type JobSalaryInput = number | null;
export type JobDate = string | null;

export interface JobCategoryCount {
  jobs?: number;
}
export interface JobCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  _count?: JobCategoryCount;
}
export interface JobCompany {
  id: string;
  name: string;
  logoUrl: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  district: string | null;
  verified: boolean;
}
export interface JobClient {
  id: string;
  name: string;
  email: string | null;
}

// Old structured JSON entries still exist in previously saved jobs.
export interface JobEducation {
  degree: string;
  institution: string;
  fieldOfStudy: string;
  passingYear: string;
}
export interface JobExperience {
  jobTitle: string;
  companyName: string;
  employmentType: EmploymentType;
  startDate: string;
  endDate: string | null;
  currentlyWorking: boolean;
  description: string;
}
export type JobEducationEntry = JobEducation | string;
export type JobExperienceEntry = JobExperience | string;
export interface JobRelationCount {
  applications?: number;
}

export interface Job {
  id: string;
  clientId: string;
  companyId: string | null;
  categoryId: string | null;
  title: string;
  slug: string;
  description: string;
  district: string | null;
  employmentType: EmploymentType;
  // Optional for compatibility with older response producers/fixtures.
  employmentTypes?: JobEmploymentType[];
  workMode?: JobWorkMode | null;
  vacancies: number;
  education: JobEducationEntry[] | null;
  experience: JobExperienceEntry[] | null;
  salaryMin: JobSalaryAmount;
  salaryMax: JobSalaryAmount;
  salaryCurrency: string;
  skills: string[];
  requirements: string[];
  benefits: string[];
  completedSteps: number;
  status: JobStatus;
  rejectionReason: string | null;
  applicationDeadline: JobDate;
  publishedAt: JobDate;
  createdAt: string;
  updatedAt: string;
  client: JobClient;
  company: JobCompany | null;
  category: JobCategory | null;
  _count?: JobRelationCount;
}

// New creates use both modern fields; old clients can still send the scalar.
export type JobEmploymentSelection =
  | {
      employmentTypes: JobEmploymentType[];
      workMode: JobWorkMode;
      employmentType?: EmploymentType;
    }
  | {
      employmentType: EmploymentType;
      employmentTypes?: never;
      workMode?: JobWorkMode;
    };

interface JobBasicPayload {
  title: string;
  description: string;
  category: string;
  companyId?: string | null;
  district?: string;
  vacancies?: number;
}
interface JobOptionalPayload {
  education?: JobEducationEntry[] | null;
  experience?: JobExperienceEntry[] | null;
  salaryMin?: JobSalaryInput;
  salaryMax?: JobSalaryInput;
  applicationDeadline?: JobDate;
  skills?: string[];
  requirements?: string[];
  benefits?: string[];
}
export type CreateJobPayload = JobBasicPayload &
  JobOptionalPayload &
  JobEmploymentSelection;
// PATCH can change a single field. Omission preserves the stored value.
export type UpdateJobPayload = Partial<
  JobBasicPayload &
    JobOptionalPayload & {
      employmentType: EmploymentType;
      employmentTypes: JobEmploymentType[];
      workMode: JobWorkMode;
    }
>;
export type JobPostingStep1Payload = JobBasicPayload & {
  companyId: string;
  vacancies: number;
} & JobEmploymentSelection;
export interface JobPostingStep2Payload {
  education: JobEducationEntry[] | null;
  experience: JobExperienceEntry[] | null;
}
export interface JobPostingStep3Payload {
  salaryMin: JobSalaryInput;
  salaryMax: JobSalaryInput;
  applicationDeadline: JobDate;
}
export interface JobPostingStep4Payload {
  skills: string[];
  requirements: string[];
  benefits: string[];
}
export interface JobPostingPayloadMap {
  1: JobPostingStep1Payload;
  2: JobPostingStep2Payload;
  3: JobPostingStep3Payload;
  4: JobPostingStep4Payload;
}
export type JobPostingStepPayload<T extends JobPostingDataStep> =
  JobPostingPayloadMap[T];
export type CreateJobPostingDraftPayload = JobPostingStep1Payload;
export type SaveJobPostingStepPayload = {
  [Step in JobPostingDataStep]: {
    step: Step;
    data: JobPostingPayloadMap[Step];
  };
}[JobPostingDataStep];

export interface JobSearchParams {
  q?: string;
  category?: string;
  district?: string;
  employmentType?: JobSearchEmploymentType;
  employmentTypes?: JobEmploymentType[];
  workMode?: JobWorkMode;
  page?: number;
  limit?: number;
}
export interface JobFilterState {
  q: string;
  category: string;
  district: string;
  employmentType: EmploymentType | "";
  employmentTypes?: JobEmploymentType[];
  workMode?: JobWorkMode | "";
  page: number;
  limit: number;
}
export interface JobPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
export interface JobListResponse {
  items: Job[];
  pagination: JobPagination;
}
export interface JobApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
export interface JobValidationIssue {
  path?: (string | number)[];
  message: string;
  code?: string;
}
export interface JobValidationErrors {
  formErrors?: string[];
  fieldErrors?: Record<string, string[] | string | undefined>;
  issues?: JobValidationIssue[];
}
export interface JobApiErrorResponse {
  success?: false;
  message?: string;
  errors?: JobValidationErrors;
}
export interface JobActionResponse extends JobApiResponse<Job> {}

// Transitional fields are optional until all form components are updated.
export interface JobFormData {
  title: string;
  description: string;
  category: string;
  companyId: string;
  district: string;
  employmentType: EmploymentType;
  employmentTypes?: JobEmploymentType[];
  workMode?: JobWorkMode | "";
  vacancies: number;
  education: string[];
  experience: string[];
  salaryMin: string;
  salaryMax: string;
  applicationDeadline: string;
  skills: string[];
  requirements: string[];
  benefits: string[];
}
export type JobFormFieldErrors = Partial<Record<keyof JobFormData, string>>;
export interface JobPostingProgress {
  jobId: string | null;
  currentStep: JobPostingStep;
  completedSteps: number;
  totalSteps: 5;
}
export interface JobPostingRequestState {
  loading: boolean;
  saving: boolean;
  submitting: boolean;
  error: string | null;
}
