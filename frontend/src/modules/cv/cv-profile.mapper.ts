import type { ProfileUser } from "@/modules/profile/profile.api";
import type {
  CVContent,
  CVEducation,
  CVEmploymentType,
  CVExperience,
} from "./cv.types";

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback = ""): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return fallback;
}

function getArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Convert a backend profile-avatar path into an absolute HTTP(S) URL.
 * CV validation accepts HTTP(S) links, not raw upload paths or blob URLs.
 */
export function resolveCVPhotoUrl(value: unknown): string {
  const input = getString(value);
  if (!input) return "";

  try {
    const isLocalAvatar = input.startsWith("/uploads/profile-avatars/");
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

    const url = isLocalAvatar
      ? new URL(input, new URL(apiUrl).origin)
      : new URL(input);

    if (
      (url.protocol !== "http:" && url.protocol !== "https:") ||
      url.username ||
      url.password ||
      (isLocalAvatar &&
        !url.pathname.startsWith("/uploads/profile-avatars/")) ||
      url.href.length > 500
    ) {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

function getDate(value: unknown): string {
  const date = getString(value);

  if (!date) return "";

  if (/^\d{4}-\d{2}$/.test(date) || /^\d{4}$/.test(date)) {
    return date;
  }

  const parsed = new Date(date);

  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}`;
  }

  return date;
}

const ALLOWED_EMPLOYMENT_TYPES: CVEmploymentType[] = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "INTERNSHIP",
  "FREELANCE",
];

function getEmploymentType(value: unknown): CVEmploymentType {
  const normalized = getString(value).toUpperCase();

  if (ALLOWED_EMPLOYMENT_TYPES.includes(normalized as CVEmploymentType)) {
    return normalized as CVEmploymentType;
  }

  return "FULL_TIME";
}

function mapEducation(value: unknown): CVEducation[] {
  return getArray(value)
    .filter(isRecord)
    .map((item) => ({
      institution: getString(item.institution),
      degree: getString(item.degree),
      fieldOfStudy: getString(item.fieldOfStudy ?? item.department),
      startDate: getDate(item.startDate ?? item.startYear),
      endDate: getDate(item.endDate ?? item.endYear),
      description: getString(item.description),
    }))
    .filter((item) => item.institution.length > 0 || item.degree.length > 0);
}

function mapExperience(value: unknown): CVExperience[] {
  return getArray(value)
    .filter(isRecord)
    .map((item) => {
      const currentlyWorking = item.currentlyWorking === true;
      return {
        company: getString(item.company),
        position: getString(item.position ?? item.jobTitle),
        employmentType: getEmploymentType(item.employmentType),
        location: getString(item.location),
        startDate: getDate(item.startDate),
        endDate: currentlyWorking ? "" : getDate(item.endDate),
        currentlyWorking,
        description: getString(item.description),
      };
    })
    .filter((item) => item.company.length > 0 || item.position.length > 0);
}

function mapSkills(value: unknown): string[] {
  const unique = new Map<string, string>();

  for (const item of getArray(value)) {
    const skill = getString(item);
    if (!skill) continue;
    const normalized = skill.toLowerCase();
    if (!unique.has(normalized)) unique.set(normalized, skill);
  }

  return Array.from(unique.values()).slice(0, 30);
}

export function createEmptyCVContent(): CVContent {
  return {
    personalInfo: {
      fullName: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      country: "",
      professionalTitle: "",
      summary: "",
      photoUrl: "",
    },
    education: [],
    experience: [],
    skills: [],
    projects: [],
    certifications: [],
    languages: [],
    references: "",
  };
}

export function mapProfileToCVContent(user: ProfileUser): CVContent {
  const profile = user.profile;

  return {
    personalInfo: {
      fullName: getString(user.name),
      email: getString(user.email),
      phone: getString(user.phone),
      address: getString(profile?.address),
      city: getString(profile?.district),
      country: "",
      professionalTitle: getString(profile?.headline),
      summary: getString(profile?.summary),
      photoUrl: resolveCVPhotoUrl(user.avatarUrl),
    },
    education: mapEducation(profile?.education),
    experience: mapExperience(profile?.experience),
    skills: mapSkills(profile?.skills),
    projects: [],
    certifications: [],
    languages: [],
    references: "",
  };
}
