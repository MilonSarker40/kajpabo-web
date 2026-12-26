export type CVTemplate =
  | "MODERN_PROFESSIONAL"
  | "CREATIVE"
  | "ATS_FRIENDLY"
  | "EXECUTIVE"
  | "FRESH_GRADUATE"
  | "ELEGANT";

export type CVEmploymentType =
  | "FULL_TIME"
  | "PART_TIME"
  | "CONTRACT"
  | "INTERNSHIP"
  | "FREELANCE";

// ==========================================
// PERSONAL INFORMATION
// ==========================================

export interface CVPersonalInfo {
  fullName: string;
  email: string;

  phone?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;

  professionalTitle?: string | null;
  summary?: string | null;
  photoUrl?: string | null;
}

// ==========================================
// EDUCATION
// ==========================================

export interface CVEducation {
  institution: string;
  degree: string;

  fieldOfStudy?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
}

// ==========================================
// EXPERIENCE
// ==========================================

export interface CVExperience {
  company: string;
  position: string;

  employmentType?: CVEmploymentType | null;
  location?: string | null;

  startDate?: string | null;
  endDate?: string | null;

  currentlyWorking?: boolean | null;
  description?: string | null;
}

// ==========================================
// PROJECTS
// ==========================================

export interface CVProject {
  name: string;

  description?: string | null;
  technologies?: string[];
  projectUrl?: string | null;
}

// ==========================================
// CERTIFICATIONS
// ==========================================

export interface CVCertification {
  name: string;

  issuingOrganization?: string | null;
  issueDate?: string | null;
  credentialUrl?: string | null;
}

// ==========================================
// LANGUAGES
// ==========================================

export interface CVLanguage {
  name: string;
  proficiency?: string | null;
}

// ==========================================
// CV CONTENT
// ==========================================

export interface CVContent {
  personalInfo: CVPersonalInfo;

  education: CVEducation[];
  experience: CVExperience[];

  skills: string[];

  projects: CVProject[];
  certifications: CVCertification[];

  languages: CVLanguage[];
  references: string | null;
}

// ==========================================
// CV MODEL
// ==========================================

export interface CV {
  id: string;
  userId: string;

  title: string;
  template: CVTemplate;

  content: CVContent;

  createdAt: string;
  updatedAt: string;
}

// ==========================================
// CREATE CV PAYLOAD
// ==========================================

export interface CreateCVPayload {
  title: string;
  template: CVTemplate;
  content: CVContent;
}

// ==========================================
// UPDATE CV PAYLOAD
// ==========================================

export interface UpdateCVPayload {
  title?: string;
  template?: CVTemplate;
  content?: CVContent;
}

// ==========================================
// API RESPONSE
// ==========================================

export interface CVApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
