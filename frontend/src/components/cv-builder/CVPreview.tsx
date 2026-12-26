"use client";

import { useState, type ReactNode } from "react";
import type { CVContent, CVTemplate } from "@/modules/cv/cv.types";

// ==========================================
// TYPES
// ==========================================

interface CVPreviewProps {
  content: CVContent;
  template: CVTemplate;
  previewId?: string;
}

interface SectionProps {
  content: CVContent;
}

interface ProfileHeaderProps {
  content: CVContent;
  centered?: boolean;
  showPhoto?: boolean;
  photoShape?: "circle" | "square";
  light?: boolean;
  showFallback?: boolean;
  compactPhoto?: boolean;
  nameClassName?: string;
  titleClassName?: string;
}

// ==========================================
// COMMON STYLES
// ==========================================

const base =
  "cv-document mx-auto min-h-[1123px] w-[794px] min-w-[794px] bg-white px-10 py-10 text-[13px] leading-[1.65] [overflow-wrap:anywhere]";

const sectionTitle =
  "mb-3 border-b border-slate-200 pb-2 text-[14px] font-bold uppercase tracking-[0.075em] text-slate-800";

const MONTH_FORMATTER = new Intl.DateTimeFormat("en", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value?: string | null): string {
  const date = value?.trim() ?? "";
  const match = /^(\d{4})-(\d{2})(?:$|[-T])/.exec(date);
  if (!match) return date;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1000 || month < 1 || month > 12) return date;
  return MONTH_FORMATTER.format(new Date(Date.UTC(year, month - 1, 1)));
}

function formatDateRange(
  start?: string | null,
  end?: string | null,
  current = false,
) {
  return [formatDate(start), current ? "Present" : formatDate(end)]
    .filter(Boolean)
    .join(" – ");
}

function resolvePhotoUrl(value?: string | null): string {
  const photo = value?.trim();
  if (!photo) return "";

  try {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
    const resolved = photo.startsWith("/uploads/profile-avatars/")
      ? new URL(photo, new URL(apiUrl).origin)
      : new URL(photo);

    if (
      !["http:", "https:"].includes(resolved.protocol) ||
      resolved.username ||
      resolved.password
    ) {
      return "";
    }

    return resolved.href;
  } catch {
    return "";
  }
}

// ==========================================
// SAFE CONTENT
// ==========================================

function getSafeContent(content: CVContent): CVContent {
  return {
    personalInfo: {
      fullName: content?.personalInfo?.fullName || "",
      email: content?.personalInfo?.email || "",
      phone: content?.personalInfo?.phone || "",
      address: content?.personalInfo?.address || "",
      city: content?.personalInfo?.city || "",
      country: content?.personalInfo?.country || "",
      professionalTitle: content?.personalInfo?.professionalTitle || "",
      summary: content?.personalInfo?.summary || "",
      photoUrl: content?.personalInfo?.photoUrl || "",
    },

    education: Array.isArray(content?.education) ? content.education : [],

    experience: Array.isArray(content?.experience) ? content.experience : [],

    skills: Array.isArray(content?.skills) ? content.skills : [],

    projects: Array.isArray(content?.projects) ? content.projects : [],

    certifications: Array.isArray(content?.certifications)
      ? content.certifications
      : [],

    languages: Array.isArray(content?.languages) ? content.languages : [],

    references: content?.references || "",
  };
}

// ==========================================
// CONTACT INFORMATION
// ==========================================

function ContactInfo({
  content,
  centered = false,
  light = false,
}: SectionProps & { centered?: boolean; light?: boolean }) {
  const { email, phone, address, city, country } = content.personalInfo;
  const location = [address, city, country]
    .map((value) => value?.trim())
    .filter(Boolean)
    .join(", ");
  const contacts = [email, phone, location]
    .map((value) => value?.trim())
    .filter(Boolean);

  if (!contacts.length) return null;

  return (
    <div
      className={`mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] leading-[1.6] ${centered ? "justify-center" : ""}`}
      style={{ color: light ? "#e8edf9" : "#475569" }}
    >
      {contacts.map((contact, index) => (
        <span
          key={index}
          className="inline-flex min-w-0 max-w-full items-baseline gap-3"
        >
          {index > 0 && (
            <span aria-hidden="true" className="opacity-60">
              ·
            </span>
          )}
          <span className="min-w-0 break-words [overflow-wrap:anywhere]">
            {contact}
          </span>
        </span>
      ))}
    </div>
  );
}

// A native image avoids Next.js remote image configuration and supports PDF capture.
function ProfilePhoto({
  src,
  name,
  shape,
  light,
  showFallback,
  compact,
}: {
  src: string;
  name: string;
  shape: "circle" | "square";
  light: boolean;
  showFallback: boolean;
  compact: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const hasImage = Boolean(src) && !failed;
  if (!hasImage && !showFallback) return null;

  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => Array.from(part)[0] || "")
      .join("")
      .toUpperCase() || "CV";

  const size = compact ? 84 : 108;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden ${shape === "circle" ? "rounded-full" : "rounded-[14px]"}`}
      style={{
        width: size,
        height: size,
        border: light
          ? "3px solid rgba(255,255,255,0.85)"
          : "3px solid #e2e8f0",
        backgroundColor: light ? "rgba(255,255,255,0.16)" : "#f1f5f9",
        color: light ? "#ffffff" : "#475569",
      }}
    >
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ? `${name}'s profile photo` : "Profile photo"}
          width={size}
          height={size}
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
          className="block h-full w-full object-cover object-center"
        />
      ) : (
        <span
          aria-hidden="true"
          className="text-[30px] font-bold tracking-tight"
        >
          {initials}
        </span>
      )}
    </div>
  );
}

function ProfileHeader({
  content,
  centered = false,
  showPhoto = true,
  photoShape = "circle",
  light = false,
  showFallback = true,
  compactPhoto = false,
  nameClassName = "text-[34px] font-extrabold tracking-[-0.025em]",
  titleClassName = "text-[15px] font-medium",
}: ProfileHeaderProps) {
  const info = content.personalInfo;
  const photo = resolvePhotoUrl(info.photoUrl);
  const name = info.fullName?.trim() || "";

  return (
    <div
      className={`flex gap-5 ${centered ? "flex-col items-center text-center" : "items-center"}`}
    >
      {showPhoto && (
        <ProfilePhoto
          key={photo}
          src={photo}
          name={name}
          shape={photoShape}
          light={light}
          showFallback={showFallback}
          compact={compactPhoto}
        />
      )}

      <div className="min-w-0 flex-1">
        <h1
          className={`break-words leading-[1.14] [overflow-wrap:anywhere] ${nameClassName}`}
        >
          {name || "Your Name"}
        </h1>
        {info.professionalTitle?.trim() && (
          <p className={`mt-2 leading-snug ${titleClassName}`}>
            {info.professionalTitle}
          </p>
        )}
        <ContactInfo content={content} centered={centered} light={light} />
      </div>
    </div>
  );
}

// ==========================================
// SECTION HEADING
// ==========================================

function SectionHeading({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <h3 className={`${sectionTitle} ${className}`}>{children}</h3>;
}

// ==========================================
// PROFESSIONAL SUMMARY
// ==========================================

function SummarySection({ content }: SectionProps) {
  const summary = content.personalInfo.summary;

  if (!summary) return null;

  return (
    <section className="break-inside-avoid [overflow-wrap:anywhere]">
      <SectionHeading>Professional Summary</SectionHeading>

      <p className="whitespace-pre-line text-[13px] leading-[1.7] text-slate-700">
        {summary}
      </p>
    </section>
  );
}

// ==========================================
// EXPERIENCE
// ==========================================

function ExperienceSection({ content }: SectionProps) {
  if (!content.experience.length) return null;

  return (
    <section>
      <SectionHeading>Work Experience</SectionHeading>

      <div className="space-y-4">
        {content.experience.map((item, index) => (
          <div
            key={`${item.company}-${item.position}-${index}`}
            className="break-inside-avoid [overflow-wrap:anywhere]"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="text-[15px] font-bold leading-snug text-slate-900">
                {item.position}
              </h4>

              {(item.startDate || item.endDate || item.currentlyWorking) && (
                <span className="text-[12px] leading-snug text-slate-500">
                  {formatDateRange(
                    item.startDate,
                    item.endDate,
                    Boolean(item.currentlyWorking),
                  )}
                </span>
              )}
            </div>

            <p className="mt-1 text-[13px] font-semibold text-slate-700">
              {item.company}
              {item.location ? ` | ${item.location}` : ""}
            </p>

            {item.employmentType && (
              <p className="mt-1 text-[12px] capitalize italic text-slate-500">
                {item.employmentType.replaceAll("_", " ").toLowerCase()}
              </p>
            )}

            {item.description && (
              <p className="mt-2 whitespace-pre-line text-[13px] leading-[1.65] text-slate-600">
                {item.description}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// EDUCATION
// ==========================================

function EducationSection({ content }: SectionProps) {
  if (!content.education.length) return null;

  return (
    <section>
      <SectionHeading>Education</SectionHeading>

      <div className="space-y-4">
        {content.education.map((item, index) => (
          <div
            key={`${item.institution}-${item.degree}-${index}`}
            className="break-inside-avoid [overflow-wrap:anywhere]"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <h4 className="text-[15px] font-bold leading-snug text-slate-900">
                {item.degree}
              </h4>

              {(item.startDate || item.endDate) && (
                <span className="text-[12px] leading-snug text-slate-500">
                  {formatDateRange(item.startDate, item.endDate)}
                </span>
              )}
            </div>

            <p className="mt-1 text-[13px] font-medium text-slate-700">
              {item.institution}
              {item.fieldOfStudy ? ` | ${item.fieldOfStudy}` : ""}
            </p>

            {item.description && (
              <p className="mt-2 whitespace-pre-line text-[13px] leading-[1.65] text-slate-600">
                {item.description}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// SKILLS
// ==========================================

function SkillsSection({
  content,
  style = "rounded-full bg-slate-100 px-3 py-1 text-slate-700",
}: SectionProps & { style?: string }) {
  if (!content.skills.length) return null;

  return (
    <section>
      <SectionHeading>Skills</SectionHeading>

      <div className="flex flex-wrap gap-2">
        {content.skills.map((skill, index) => (
          <span
            key={`${skill}-${index}`}
            className={`text-[12px] font-medium leading-snug ${style}`}
          >
            {skill}
          </span>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// PROJECTS
// ==========================================

function ProjectsSection({ content }: SectionProps) {
  if (!content.projects.length) return null;

  return (
    <section>
      <SectionHeading>Projects</SectionHeading>

      <div className="space-y-4">
        {content.projects.map((project, index) => (
          <div
            key={`${project.name}-${index}`}
            className="break-inside-avoid [overflow-wrap:anywhere]"
          >
            <h4 className="text-[15px] font-bold leading-snug text-slate-900">
              {project.name}
            </h4>

            {project.description && (
              <p className="mt-1 whitespace-pre-line text-[13px] leading-[1.65] text-slate-600">
                {project.description}
              </p>
            )}

            {project.technologies?.length ? (
              <p className="mt-2 text-[13px] text-slate-600">
                <strong>Technologies:</strong> {project.technologies.join(", ")}
              </p>
            ) : null}

            {project.projectUrl && (
              <p className="mt-1 break-all text-[12px] text-blue-700">
                {project.projectUrl}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// CERTIFICATIONS
// ==========================================

function CertificationsSection({ content }: SectionProps) {
  if (!content.certifications.length) return null;

  return (
    <section>
      <SectionHeading>Certifications</SectionHeading>

      <div className="space-y-3">
        {content.certifications.map((item, index) => (
          <div
            key={`${item.name}-${index}`}
            className="break-inside-avoid [overflow-wrap:anywhere]"
          >
            <div className="flex flex-wrap justify-between gap-2">
              <h4 className="text-[15px] font-semibold leading-snug text-slate-900">
                {item.name}
              </h4>

              {item.issueDate && (
                <span className="text-[12px] leading-snug text-slate-500">
                  {formatDate(item.issueDate)}
                </span>
              )}
            </div>

            {item.issuingOrganization && (
              <p className="mt-1 text-[13px] text-slate-600">
                {item.issuingOrganization}
              </p>
            )}

            {item.credentialUrl && (
              <p className="mt-1 break-all text-[12px] text-blue-700">
                {item.credentialUrl}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// LANGUAGES
// ==========================================

function LanguagesSection({ content }: SectionProps) {
  if (!content.languages.length) return null;

  return (
    <section>
      <SectionHeading>Languages</SectionHeading>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {content.languages.map((item, index) => (
          <p
            key={`${item.name}-${index}`}
            className="text-[13px] text-slate-700"
          >
            <strong>{item.name}</strong>
            {item.proficiency ? ` — ${item.proficiency}` : ""}
          </p>
        ))}
      </div>
    </section>
  );
}

// ==========================================
// REFERENCES
// ==========================================

function ReferencesSection({ content }: SectionProps) {
  if (!content.references) return null;

  return (
    <section>
      <SectionHeading>References</SectionHeading>

      <p className="whitespace-pre-line text-[13px] leading-[1.65] text-slate-600">
        {content.references}
      </p>
    </section>
  );
}

// ==========================================
// ALL CV SECTIONS
// ==========================================

function CVSections({
  content,
  className = "",
}: SectionProps & { className?: string }) {
  return (
    <div className={`space-y-6 ${className}`}>
      <SummarySection content={content} />
      <ExperienceSection content={content} />
      <EducationSection content={content} />
      <SkillsSection content={content} />
      <ProjectsSection content={content} />
      <CertificationsSection content={content} />
      <LanguagesSection content={content} />
      <ReferencesSection content={content} />
    </div>
  );
}

// ==========================================
// CREATIVE TEMPLATE
// ==========================================

function CreativeTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} overflow-hidden border-t-8 border-fuchsia-600 text-slate-800`}
    >
      <header
        className="relative overflow-hidden rounded-2xl p-7 text-white"
        style={{
          background: "linear-gradient(135deg, #a21caf, #7e22ce, #3730a3)",
        }}
      >
        <div className="absolute -right-10 -top-10 size-44 rounded-full border-[25px] border-white/10" />

        <div className="absolute -bottom-16 right-24 size-40 rounded-full bg-fuchsia-400/20 blur-2xl" />

        <div className="relative z-10">
          <ProfileHeader content={content} centered light />
        </div>
      </header>

      <div className="mt-8">
        <CVSections
          content={content}
          className="text-slate-800 [&_h3]:border-fuchsia-200 [&_h3]:text-fuchsia-800"
        />
      </div>
    </article>
  );
}

// ==========================================
// ATS FRIENDLY TEMPLATE
// ==========================================

function AtsFriendlyTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} font-sans text-black`}
    >
      <header className="border-b-2 border-black pb-5 text-center">
        <ProfileHeader
          content={content}
          centered
          compactPhoto
          showFallback={false}
          nameClassName="text-[32px] font-bold tracking-tight"
          titleClassName="text-[15px] font-medium"
        />
      </header>

      <CVSections
        content={content}
        className="mt-6 text-black [&_h3]:border-black [&_h3]:text-black"
      />
    </article>
  );
}

// ==========================================
// EXECUTIVE TEMPLATE
// ==========================================

function ExecutiveTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} border-t-[10px] border-amber-700 text-slate-800`}
    >
      <header className="border-b border-amber-200 pb-7">
        <div className="mb-5 h-1 w-16 bg-amber-700" />

        <ProfileHeader
          content={content}
          photoShape="square"
          nameClassName="text-[35px] font-bold tracking-tight"
          titleClassName="text-[15px] font-semibold text-amber-800"
        />

        {content.personalInfo.summary?.trim() && (
          <div className="mt-5 border-l-4 border-amber-700 pl-4">
            <p className="text-[13px] font-semibold uppercase tracking-[0.1em] text-amber-800">
              Executive Profile
            </p>

            <p className="mt-2 whitespace-pre-line text-[13px] leading-[1.7] text-slate-600">
              {content.personalInfo.summary}
            </p>
          </div>
        )}
      </header>

      <div className="mt-7">
        <CVSections
          content={{
            ...content,
            personalInfo: {
              ...content.personalInfo,
              summary: "",
            },
          }}
          className="text-slate-800 [&_h3]:border-amber-200 [&_h3]:text-amber-900"
        />
      </div>
    </article>
  );
}

// ==========================================
// FRESH GRADUATE TEMPLATE
// ==========================================

function FreshGraduateTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} text-slate-800`}
    >
      <header
        className="relative overflow-hidden rounded-2xl p-7 text-white"
        style={{ background: "linear-gradient(90deg, #1d4ed8, #0e7490)" }}
      >
        <div className="absolute -right-10 -top-10 size-40 rounded-full border-[20px] border-white/10" />

        <div className="relative z-10">
          <ProfileHeader content={content} light />
        </div>
      </header>

      <div className="mt-7 grid grid-cols-1 gap-6 [&_h3]:border-blue-200 [&_h3]:text-blue-900">
        <SummarySection content={content} />

        <EducationSection content={content} />

        <ExperienceSection content={content} />

        <SkillsSection
          content={content}
          style="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-800"
        />

        <ProjectsSection content={content} />

        <CertificationsSection content={content} />

        <LanguagesSection content={content} />

        <ReferencesSection content={content} />
      </div>
    </article>
  );
}

// ==========================================
// ELEGANT TEMPLATE
// ==========================================

function ElegantTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} font-serif text-stone-800`}
    >
      <header className="border-y border-stone-300 py-8 text-center">
        <p className="mb-3 text-xs uppercase tracking-[0.35em] text-stone-500">
          Curriculum Vitae
        </p>

        <ProfileHeader
          content={content}
          centered
          compactPhoto
          showFallback={false}
          nameClassName="font-serif text-[36px] font-semibold tracking-wide"
          titleClassName="text-[15px] italic text-stone-600"
        />
      </header>

      <div className="mt-8">
        <CVSections
          content={content}
          className="text-stone-800 [&_h3]:border-stone-300 [&_h3]:font-serif [&_h3]:tracking-[0.16em] [&_h3]:text-stone-700"
        />
      </div>
    </article>
  );
}

// ==========================================
// MODERN PROFESSIONAL TEMPLATE
// ==========================================

function ModernProfessionalTemplate({ content, previewId }: CVPreviewProps) {
  return (
    <article
      id={previewId}
      aria-label="CV document"
      className={`${base} text-slate-800`}
    >
      <header
        className="relative overflow-hidden rounded-2xl p-7 text-white"
        style={{
          background: "linear-gradient(90deg, #312e81, #3730a3, #1d4ed8)",
        }}
      >
        <div className="absolute -right-12 -top-16 size-48 rounded-full bg-blue-400/15" />

        <div className="absolute -bottom-16 right-32 size-40 rounded-full bg-indigo-300/10 blur-2xl" />

        <div className="relative z-10">
          <ProfileHeader content={content} light />
        </div>
      </header>

      <div className="mt-7">
        <CVSections
          content={content}
          className="text-slate-800 [&_h3]:border-indigo-200 [&_h3]:text-indigo-900"
        />
      </div>
    </article>
  );
}

// ==========================================
// MAIN CV PREVIEW
// ==========================================

export default function CVPreview({
  content,
  template,
  previewId = "cv-preview",
}: CVPreviewProps) {
  const data = getSafeContent(content);

  const templateProps: CVPreviewProps = {
    content: data,
    template,
    previewId,
  };

  switch (template) {
    case "CREATIVE":
      return <CreativeTemplate {...templateProps} />;

    case "ATS_FRIENDLY":
      return <AtsFriendlyTemplate {...templateProps} />;

    case "EXECUTIVE":
      return <ExecutiveTemplate {...templateProps} />;

    case "FRESH_GRADUATE":
      return <FreshGraduateTemplate {...templateProps} />;

    case "ELEGANT":
      return <ElegantTemplate {...templateProps} />;

    case "MODERN_PROFESSIONAL":
    default:
      return <ModernProfessionalTemplate {...templateProps} />;
  }
}
