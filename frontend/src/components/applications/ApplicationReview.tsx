"use client";

import type { ReactNode } from "react";

import {
  AlertCircle,
  BriefcaseBusiness,
  CheckCircle2,
  ExternalLink,
  FileText,
  GraduationCap,
  UserRound,
  CircleOff,
  CalendarDays,
  ClipboardList,
} from "lucide-react";

import type { ProfileUser } from "@/modules/profile/profile.api";

import type { ApplicationResume } from "@/modules/applications/application.types";

import { getResumeFileUrl } from "@/modules/resume/resume.api";

// ==========================================
// TYPES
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

interface EmployeeProfileReview {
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

interface ApplicationReviewProps {
  jobTitle: string;
  coverLetter: string;
  resumeUrl: string;
  employee: ProfileUser | null;
  profile: EmployeeProfileReview;

  // Optional: show the original resume title and default badge.
  selectedResume?: ApplicationResume;
}

// ==========================================
// DISPLAY HELPERS
// ==========================================

function displayText(value?: string | null): string {
  return value?.trim() || "Not provided";
}

function formatDate(value?: string | null): string {
  const input = value?.trim();

  if (!input) return "";

  // A year alone should stay a year, not become an invented date.
  if (/^\d{4}$/.test(input)) return input;

  // Month-only dates are common in CV forms.
  const month = /^(\d{4})-(\d{2})$/.exec(input);

  if (month) {
    const monthNumber = Number(month[2]);

    if (monthNumber < 1 || monthNumber > 12) return input;

    const date = new Date(`${input}-01T00:00:00Z`);

    if (!Number.isFinite(date.getTime())) return input;

    return new Intl.DateTimeFormat("en-BD", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  }

  // Preserve date-only fields without a local timezone day shift.
  const dateOnly = /^(\d{4}-\d{2}-\d{2})$/.exec(input);

  const date = new Date(dateOnly ? `${dateOnly[1]}T00:00:00Z` : input);

  if (!Number.isFinite(date.getTime())) return input;

  // Do not normalize an invalid calendar date, e.g. 2026-02-31.
  if (dateOnly && date.toISOString().slice(0, 10) !== dateOnly[1]) {
    return input;
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Asia/Dhaka",
  }).format(date);
}

function formatPeriod(
  start?: string,
  end?: string,
  currentlyWorking = false,
): string {
  const from = formatDate(start);
  const to = currentlyWorking ? "Present" : formatDate(end);

  if (from && to) return `${from} – ${to}`;
  if (from) return `From ${from}`;
  if (currentlyWorking) return "Currently working";
  if (to) return `Until ${to}`;

  return "Dates not specified";
}

function formatLabel(value?: string | null): string {
  const text = value?.trim();

  if (!text) return "Not provided";

  return text
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

// ==========================================
// SAFE LINKS
// ==========================================

function getSafeHttpUrl(value?: string | null): string {
  if (!value?.trim()) return "";

  try {
    const url = new URL(value.trim());

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

function resolveResumeUrl(value: string): string {
  if (!value.trim()) return "";

  try {
    return getSafeHttpUrl(getResumeFileUrl(value));
  } catch {
    return "";
  }
}

// ==========================================
// NORMALIZE REVIEW DATA
// ==========================================

function uniqueSkills(values: string[]): string[] {
  const result = new Map<string, string>();

  for (const value of values) {
    const skill = value.trim();

    if (skill && !result.has(skill.toLowerCase())) {
      result.set(skill.toLowerCase(), skill);
    }
  }

  return Array.from(result.values());
}

function hasEducationDetails(item: EducationItem): boolean {
  return Object.values(item).some(
    (value) => typeof value === "string" && Boolean(value.trim()),
  );
}

function hasExperienceDetails(item: ExperienceItem): boolean {
  return Object.values(item).some(
    (value) => typeof value === "string" && Boolean(value.trim()),
  );
}

// ==========================================
// APPLICATION REVIEW
// ==========================================

export default function ApplicationReview({
  jobTitle,
  coverLetter,
  resumeUrl,
  employee,
  profile,
  selectedResume,
}: ApplicationReviewProps) {
  const skills = uniqueSkills(profile.skills ?? []);

  const education = (profile.education ?? []).filter(hasEducationDetails);

  const experience = (profile.experience ?? []).filter(hasExperienceDetails);

  const letter = coverLetter.trim();
  const validCoverLetter = letter.length >= 20 && letter.length <= 5000;

  const portfolioUrl = getSafeHttpUrl(profile.portfolioUrl);
  const previewUrl = resolveResumeUrl(resumeUrl);

  const hasSelectedResume = Boolean(resumeUrl.trim());
  const isValidPdfUrl = Boolean(
    previewUrl && new URL(previewUrl).pathname.toLowerCase().endsWith(".pdf"),
  );

  // Never display metadata belonging to a different selected file.
  const matchingResume =
    selectedResume?.fileUrl === resumeUrl ? selectedResume : undefined;

  const isApplicationUpload = Boolean(
    isValidPdfUrl &&
    new URL(previewUrl).pathname.includes("/uploads/application-resumes/"),
  );

  return (
    <div className="min-w-0 space-y-6">
      {/* HEADER */}

      <div>
        <h3 className="text-xl font-bold text-slate-900">
          Review Your Application
        </h3>

        <p className="mt-1 text-sm leading-6 text-slate-500">
          Review your details, selected resume and cover letter before
          submitting your application.
        </p>
      </div>

      {/* JOB SUMMARY */}

      <section className="flex items-start gap-4 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
          <BriefcaseBusiness size={23} />
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium text-indigo-700">Applying for</p>

          <h4 className="mt-1 break-words text-lg font-bold text-slate-900">
            {jobTitle}
          </h4>
        </div>
      </section>

      {/* PERSONAL INFORMATION */}

      <ReviewSection
        title="Personal Information"
        icon={<UserRound size={20} />}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Info label="Full Name" value={employee?.name} />
          <Info label="Email" value={employee?.email} />
          <Info label="Phone" value={employee?.phone} />
          <Info label="Date of Birth" value={formatDate(profile.dateOfBirth)} />
          <Info label="District" value={profile.district} />
          <Info label="Address" value={profile.address} />
        </div>

        {!employee && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-800"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            Your account information could not be loaded. Check your profile
            before submitting.
          </div>
        )}
      </ReviewSection>

      {/* PROFESSIONAL INFORMATION */}

      <ReviewSection
        title="Professional Information"
        icon={<BriefcaseBusiness size={20} />}
      >
        <div className="space-y-5">
          <Info label="Professional Headline" value={profile.headline} />
          <Info label="Professional Summary" value={profile.summary} />

          <div>
            <p className="text-xs font-medium text-slate-500">Skills</p>

            {skills.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1 text-sm text-slate-500">Not provided</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">Portfolio</p>

              {portfolioUrl ? (
                <a
                  href={portfolioUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex max-w-full items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
                >
                  <span className="break-all">{profile.portfolioUrl}</span>
                  <ExternalLink size={14} className="shrink-0" />
                </a>
              ) : (
                <p className="mt-1 break-words text-sm text-slate-700">
                  {displayText(profile.portfolioUrl)}
                </p>
              )}
            </div>

            <Info
              label="Availability"
              value={formatLabel(profile.availability)}
            />
          </div>
        </div>
      </ReviewSection>

      {/* EDUCATION */}

      <ReviewSection title="Education" icon={<GraduationCap size={21} />}>
        {education.length ? (
          <div className="space-y-3">
            {education.map((item, index) => (
              <article
                key={`${item.institution}-${index}`}
                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <h5 className="break-words text-sm font-bold text-slate-900">
                  {item.degree.trim() || "Degree not specified"}
                </h5>

                <p className="mt-1 break-words text-sm text-slate-600">
                  {item.institution.trim() || "Institution not specified"}
                </p>

                {item.fieldOfStudy.trim() && (
                  <p className="mt-1 break-words text-xs text-slate-500">
                    {item.fieldOfStudy}
                  </p>
                )}

                <Period value={formatPeriod(item.startYear, item.endYear)} />

                {item.description.trim() && (
                  <p className="mt-3 whitespace-pre-wrap break-words border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyInfo>No education information added.</EmptyInfo>
        )}
      </ReviewSection>

      {/* EXPERIENCE */}

      <ReviewSection
        title="Work Experience"
        icon={<BriefcaseBusiness size={20} />}
      >
        {experience.length ? (
          <div className="space-y-3">
            {experience.map((item, index) => (
              <article
                key={`${item.company}-${index}`}
                className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="break-words text-sm font-bold text-slate-900">
                      {item.position.trim() || "Position not specified"}
                    </h5>

                    <p className="mt-1 break-words text-sm text-slate-600">
                      {item.company.trim() || "Company not specified"}
                    </p>
                  </div>

                  {!!item.currentlyWorking && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                      Currently Working
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                  {item.employmentType.trim() && (
                    <span>{formatLabel(item.employmentType)}</span>
                  )}

                  {item.location.trim() && (
                    <span className="break-words">{item.location}</span>
                  )}
                </div>

                <Period
                  value={formatPeriod(
                    item.startDate,
                    item.endDate,
                    item.currentlyWorking,
                  )}
                />

                {item.description.trim() && (
                  <p className="mt-3 whitespace-pre-wrap break-words border-t border-slate-100 pt-3 text-sm leading-6 text-slate-600">
                    {item.description}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <EmptyInfo>No work experience added.</EmptyInfo>
        )}
      </ReviewSection>

      {/* SELECTED RESUME */}

      <ReviewSection title="Selected Resume" icon={<FileText size={20} />}>
        {hasSelectedResume && isValidPdfUrl ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-white text-red-500 shadow-sm">
                  <FileText size={23} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-bold text-slate-900">
                    {matchingResume?.title?.trim() || "Selected PDF Resume"}
                  </p>

                  <p className="mt-1 text-xs leading-5 text-emerald-700">
                    <CheckCircle2 size={13} className="mr-1 inline" />
                    Selected for this application
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">
                      PDF
                    </span>

                    {matchingResume?.isDefault && (
                      <span className="rounded-md bg-amber-100 px-2 py-1 text-xs font-medium text-amber-700">
                        Default Resume
                      </span>
                    )}

                    <span className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-medium text-indigo-700">
                      {isApplicationUpload
                        ? "Application PDF"
                        : "Profile Resume"}
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-emerald-200 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
              >
                View PDF
                <ExternalLink size={14} />
              </a>
            </div>
          </div>
        ) : hasSelectedResume ? (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />

            <p className="leading-6">
              This PDF could not be previewed. Return to the previous step and
              check your resume selection.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
            <CircleOff size={21} className="mt-0.5 shrink-0 text-slate-400" />

            <div>
              <p className="text-sm font-semibold text-slate-700">
                No resume selected
              </p>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Return to the previous step if you want to attach a PDF.
              </p>
            </div>
          </div>
        )}
      </ReviewSection>

      {/* COVER LETTER */}

      <ReviewSection title="Cover Letter" icon={<ClipboardList size={20} />}>
        <div className="rounded-xl bg-slate-50 p-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
          {letter || "No cover letter provided."}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            {validCoverLetter ? (
              <CheckCircle2 size={15} className="text-emerald-600" />
            ) : (
              <AlertCircle size={15} className="text-amber-600" />
            )}
            {validCoverLetter
              ? "Cover letter length is valid"
              : "Cover letter must contain 20 to 5000 characters"}
          </span>

          <span className="text-xs tabular-nums text-slate-500">
            {letter.length}/5000
          </span>
        </div>
      </ReviewSection>

      {/* FINAL CONFIRMATION */}

      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <AlertCircle size={19} className="mt-0.5 shrink-0 text-blue-600" />

        <p className="text-sm leading-6 text-blue-800">
          By submitting this application, you confirm that the information
          provided is accurate. Your selected resume and cover letter will be
          submitted with the application.
        </p>
      </div>
    </div>
  );
}

// ==========================================
// REVIEW SECTION
// ==========================================

function ReviewSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          {icon}
        </div>

        <h4 className="text-base font-bold text-slate-900">{title}</h4>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-5">{children}</div>
    </section>
  );
}

// ==========================================
// SHARED DISPLAY COMPONENTS
// ==========================================

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium text-slate-500">{label}</p>

      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-800">
        {displayText(value)}
      </p>
    </div>
  );
}

function Period({ value }: { value: string }) {
  return (
    <p className="mt-3 flex items-center gap-1.5 text-xs leading-5 text-slate-500">
      <CalendarDays size={14} className="shrink-0" />
      {value}
    </p>
  );
}

function EmptyInfo({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-500">
      {children}
    </p>
  );
}
