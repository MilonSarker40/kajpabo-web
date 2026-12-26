export const JOB_QUALIFICATION_LIMITS = {
  maxEntries: 20,
  maxLength: 3000,
} as const;

// ==========================================
// CLEAN REQUIREMENTS
// ==========================================

export function cleanJobRequirements(items: readonly string[]): string[] {
  return items.map((item) => item.trim()).filter(Boolean);
}

// ==========================================
// SAFE VALUE HELPERS
// ==========================================

function getText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

function getEntries(value: unknown): unknown[] {
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

function getRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

// ==========================================
// NORMALIZE EDUCATION
// ==========================================

export function normalizeJobEducation(value: unknown): string[] {
  return getEntries(value)
    .map((entry) => {
      if (typeof entry === "string") {
        return entry.trim();
      }
      const item = getRecord(entry);
      if (!item) return "";
      const passingYear = getText(item.passingYear);

      return [
        getText(item.degree),
        getText(item.fieldOfStudy),
        getText(item.institution),
        passingYear ? `Passing year: ${passingYear}` : "",
      ]
        .filter(Boolean)
        .join(" · ");
    })
    .filter(Boolean);
}

// ==========================================
// NORMALIZE DATE
// ==========================================

function getDateText(value: unknown): string {
  const date = getText(value);
  return /^\d{4}-\d{2}-\d{2}T/.test(date) ? date.slice(0, 10) : date;
}

// ==========================================
// NORMALIZE EXPERIENCE
// ==========================================

export function normalizeJobExperience(value: unknown): string[] {
  return getEntries(value)
    .map((entry) => {
      if (typeof entry === "string") {
        return entry.trim();
      }

      const item = getRecord(entry);

      if (!item) return "";

      const duration = [
        getDateText(item.startDate),
        item.currentlyWorking === true ? "Present" : getDateText(item.endDate),
      ]
        .filter(Boolean)
        .join(" – ");

      const details = [
        getText(item.jobTitle),
        getText(item.companyName),
        getText(item.employmentType).replace(/_/g, " "),
        duration,
      ]
        .filter(Boolean)
        .join(" · ");

      return [details, getText(item.description)].filter(Boolean).join("\n");
    })
    .filter(Boolean);
}
