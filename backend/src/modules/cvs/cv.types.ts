import type { CVTemplate } from "@prisma/client";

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

  employmentType?: string | null;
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
  technologies?: string[] | null;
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

  languages?: CVLanguage[] | null;
  references?: string | null;
}

// ==========================================
// CREATE CV INPUT
// ==========================================

export interface CreateCVInput {
  title: string;
  template: CVTemplate;
  content: CVContent;
}

// ==========================================
// UPDATE CV INPUT
// ==========================================

export interface UpdateCVInput {
  title?: string;
  template?: CVTemplate;
  content?: CVContent;
}
