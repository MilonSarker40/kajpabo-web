"use client";

import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  UserRound,
} from "lucide-react";
import { useAuthStore } from "@/modules/auth/auth.store";
import {
  profileApi,
  type Profile,
  type ProfileUser,
} from "@/modules/profile/profile.api";
import { getResumeFileUrl } from "@/modules/resume/resume.api";
import EmployeeReviewsSection, {
  EmployeeRatingBadge,
} from "@/components/employee-reviews/EmployeeReviewsSection";

const PROFILE_URL = "/dashboard/employee/profile";
const card =
  "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600";

function safeHttpUrl(value?: string | null): string | null {
  if (!value?.trim()) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function assetUrl(value?: string | null): string | null {
  const input = value?.trim();
  if (!input) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(input)) return safeHttpUrl(input);
  if (
    input.startsWith("//") ||
    input.includes("\\") ||
    !input.startsWith("/uploads/")
  )
    return null;
  try {
    const base =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
    const origin = new URL(base, window.location.origin).origin;
    return safeHttpUrl(new URL(input, origin).href);
  } catch {
    return null;
  }
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("") || "U"
  );
}

function text(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : typeof value === "number"
      ? String(value)
      : "";
}

function records(value: unknown): Record<string, unknown>[] {
  let input = value;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      return [];
    }
  }
  return (Array.isArray(input) ? input : [input]).filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

function date(value?: string | null, dateOnly = false): string {
  if (!value) return "";
  const parsed = new Date(value);
  if (!Number.isFinite(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: dateOnly ? "UTC" : "Asia/Dhaka",
  });
}

function availability(value?: string | null) {
  const labels: Record<string, string> = {
    AVAILABLE: "Available for work",
    BUSY: "Currently busy",
    UNAVAILABLE: "Not available",
    IMMEDIATELY: "Available immediately",
    "OPEN-TO-WORK": "Open to work",
    EMPLOYED: "Currently employed",
    FULL_TIME: "Full-time",
    PART_TIME: "Part-time",
    FREELANCE: "Freelance",
    CONTRACT: "Contract",
  };
  return value
    ? labels[value.toUpperCase()] || value.replace(/[_-]/g, " ")
    : "Not specified";
}

function getProfileData(profile: Profile | null) {
  const skills = [
    ...new Set(
      (profile?.skills ?? []).map((skill) => skill.trim()).filter(Boolean),
    ),
  ];
  const education = records(profile?.education).filter(
    (item) =>
      text(item.degree || item.title || item.qualification) &&
      text(item.institution || item.school || item.university),
  );
  const experience = records(profile?.experience).filter(
    (item) =>
      text(item.position || item.jobTitle || item.title) &&
      text(item.company || item.companyName),
  );
  const checklist = [
    {
      label: "Professional headline",
      complete: Boolean(profile?.headline?.trim()),
    },
    { label: "About me", complete: Boolean(profile?.summary?.trim()) },
    { label: "District", complete: Boolean(profile?.district?.trim()) },
    { label: "At least one skill", complete: skills.length > 0 },
    {
      label: "Education or experience",
      complete: education.length > 0 || experience.length > 0,
    },
  ];
  const completion = Math.round(
    (checklist.filter((item) => item.complete).length / checklist.length) * 100,
  );
  return { skills, education, experience, checklist, completion };
}

function Section({
  title,
  children,
  edit,
  icon: Icon,
  id,
}: {
  title: string;
  children: ReactNode;
  edit?: string;
  id?: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <section id={id} className={card + " scroll-mt-24"}>
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-6">
        <h2 className="flex min-w-0 items-center gap-2.5 text-base font-bold text-slate-900 dark:text-white">
          <Icon className="size-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          {title}
        </h2>
        {edit && (
          <Link
            href={edit}
            aria-label={`Edit ${title}`}
            className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-800"
          >
            <Pencil className="size-4" />
          </Link>
        )}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function Empty({ children, href }: { children: ReactNode; href?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 p-5 text-sm leading-6 text-slate-500 dark:border-slate-700 dark:text-slate-400">
      {children}
      {href && (
        <Link
          href={href}
          className="mt-2 flex w-fit items-center gap-1.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          <Plus className="size-4" /> Add information
        </Link>
      )}
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <Icon className="mt-1 size-[17px] shrink-0 text-slate-400" />
      <div className="min-w-0">
        <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
        <dd className="mt-1 break-words text-sm font-medium text-slate-800 dark:text-slate-200">
          {value?.trim() || "Not provided"}
        </dd>
      </div>
    </div>
  );
}

function Timeline({
  items,
  type,
}: {
  items: Record<string, unknown>[];
  type: "education" | "experience";
}) {
  return (
    <ol className="space-y-5">
      {items.map((item, i) => {
        const education = type === "education";
        const title = education
          ? text(item.degree || item.title || item.qualification)
          : text(item.position || item.jobTitle || item.title);
        const organization = education
          ? text(item.institution || item.school || item.university)
          : text(item.company || item.companyName);
        const secondary = education
          ? text(item.fieldOfStudy || item.department)
          : [
              text(item.employmentType).replaceAll("_", " "),
              text(item.location),
            ]
              .filter(Boolean)
              .join(" · ");
        const start = education
          ? text(item.startYear)
          : date(text(item.startDate), true);
        const end = education
          ? text(item.endYear)
          : item.currentlyWorking === true
            ? "Present"
            : date(text(item.endDate), true);
        return (
          <li
            key={`${type}-${i}`}
            className="relative ml-2 border-l-2 border-indigo-100 pb-2 pl-6 dark:border-slate-700"
          >
            <span
              className="absolute -left-[7px] top-1 size-3 rounded-full border-2 border-indigo-500 bg-white dark:bg-slate-900"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words text-sm font-bold text-slate-900 dark:text-white">
                  {title}
                </h3>
                <p className="mt-1 break-words text-sm text-slate-600 dark:text-slate-300">
                  {organization}
                </p>
              </div>
              {(start || end) && (
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {[start, end].filter(Boolean).join(" – ")}
                </span>
              )}
            </div>
            {secondary && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {secondary}
              </p>
            )}
            {text(item.description) && (
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600 dark:text-slate-300">
                {text(item.description)}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Loading() {
  return (
    <div
      role="status"
      className="flex min-h-72 items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400"
    >
      <Loader2 className="size-6 animate-spin text-indigo-600" /> Loading your
      profile...
    </div>
  );
}

function Avatar({
  src,
  name,
  href,
}: {
  src: string | null;
  name: string;
  href: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative size-24 shrink-0 rounded-2xl border-4 border-white bg-indigo-100 shadow-sm dark:border-slate-900 dark:bg-indigo-950 sm:size-28">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          onError={() => setFailed(true)}
          className="size-full rounded-xl object-cover"
        />
      ) : (
        <div className="flex size-full items-center justify-center rounded-xl text-3xl font-bold text-indigo-700 dark:text-indigo-200">
          {initials(name)}
        </div>
      )}
      <Link
        href={href}
        aria-label="Update profile photo"
        className="absolute -bottom-2 -right-2 flex size-9 items-center justify-center rounded-full border-2 border-white bg-indigo-600 text-white hover:bg-indigo-700 dark:border-slate-900"
      >
        <Camera className="size-4" />
      </Link>
    </div>
  );
}

export default function EmployeeProfilePage() {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);

  if (!initialized) return <Loading />;
  if (!authenticated || !user?.id || user.role !== "EMPLOYEE") {
    return (
      <div
        role="alert"
        className={card + " p-6 text-sm text-slate-600 dark:text-slate-300"}
      >
        Sign in as an employee to view your profile.
      </div>
    );
  }
  return <EmployeeProfileContent key={user.id} userId={user.id} />;
}

type LoadResult = {
  attempt: number;
  data: ProfileUser | null;
  error: string | null;
};

function EmployeeProfileContent({ userId }: { userId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);

  useEffect(() => {
    let active = true;
    void profileApi.getMyProfile().then(
      (data) => {
        if (!active) return;
        if (data.id !== userId || data.role !== "EMPLOYEE") {
          setResult({
            attempt,
            data: null,
            error: "Your account has changed. Please sign in again.",
          });
        } else setResult({ attempt, data, error: null });
      },
      (error: unknown) => {
        if (active)
          setResult({
            attempt,
            data: null,
            error:
              error instanceof Error
                ? error.message
                : "Unable to load your profile.",
          });
      },
    );
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  if (!result || result.attempt !== attempt) return <Loading />;
  if (result.error || !result.data)
    return (
      <div role="alert" className={card + " p-8 text-center"}>
        <AlertCircle className="mx-auto size-8 text-red-500" />
        <h1 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
          Unable to load your profile
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          {result.error || "Please try again."}
        </p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className={primaryButton + " mt-5"}
        >
          <RefreshCw className="size-4" /> Try again
        </button>
      </div>
    );

  const data = result.data;
  const profile = data.profile;
  const editUrl = `${PROFILE_URL}/${profile ? "edit" : "create"}`;
  const { skills, education, experience, checklist, completion } =
    getProfileData(profile);
  const portfolio = safeHttpUrl(profile?.portfolioUrl);
  const avatar = assetUrl(data.avatarUrl);
  const resumes = data.resumes ?? [];
  const completed = Boolean(profile?.profileCompleted);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage your career information and professional presence.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className={secondaryButton}
            aria-label="Refresh profile"
          >
            <RefreshCw className="size-4" />
          </button>
          <Link href={editUrl} className={primaryButton}>
            {profile ? (
              <Pencil className="size-4" />
            ) : (
              <Plus className="size-4" />
            )}
            {profile ? "Edit Profile" : "Create Profile"}
          </Link>
        </div>
      </header>

      <section className={card + " overflow-hidden"}>
        <div
          className="h-28 bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 sm:h-36"
          aria-hidden="true"
        />
        <div className="relative px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
            <Avatar
              key={avatar || "empty"}
              src={avatar}
              name={data.name}
              href={editUrl}
            />
            <div className="min-w-0 flex-1 pb-1 sm:pt-12">
              <h2 className="break-words text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {data.name || "Employee"}
              </h2>
              <p className="mt-1 break-words text-sm text-slate-600 dark:text-slate-300">
                {profile?.headline || "Add your professional headline"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
                {profile?.district && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-4" />
                    {profile.district}
                  </span>
                )}
                <EmployeeRatingBadge employeeId={data.id} />
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={`size-2 rounded-full ${profile?.availability?.toUpperCase() === "AVAILABLE" ? "bg-emerald-500" : "bg-slate-400"}`}
                  />
                  {availability(profile?.availability)}
                </span>
              </div>
            </div>
            {completed && (
              <Link
                href={`/employees/${encodeURIComponent(data.id)}`}
                className={secondaryButton + " w-fit shrink-0"}
              >
                Public Profile <ExternalLink className="size-4" />
              </Link>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800 sm:grid-cols-4 sm:divide-y-0">
          {[
            ["Skills", skills.length],
            ["Education", education.length],
            ["Experience", experience.length],
            ["Resumes", resumes.length],
          ].map(([label, value]) => (
            <div key={label} className="px-5 py-4 text-center sm:text-left">
              <p className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Section title="About Me" icon={UserRound} edit={editUrl}>
            {profile?.summary?.trim() ? (
              <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 dark:text-slate-300">
                {profile.summary}
              </p>
            ) : (
              <Empty href={editUrl}>
                Introduce yourself and describe your career goals.
              </Empty>
            )}
          </Section>

          <Section title="Skills & Expertise" icon={Award} edit={editUrl}>
            {skills.length ? (
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="break-all rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950 dark:text-indigo-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            ) : (
              <Empty href={editUrl}>
                Add the skills you want employers to discover.
              </Empty>
            )}
          </Section>

          <Section
            title="Work Experience"
            icon={BriefcaseBusiness}
            edit={editUrl}
          >
            {experience.length ? (
              <Timeline type="experience" items={experience} />
            ) : (
              <Empty href={editUrl}>No work experience added yet.</Empty>
            )}
          </Section>

          <Section title="Education" icon={GraduationCap} edit={editUrl}>
            {education.length ? (
              <Timeline type="education" items={education} />
            ) : (
              <Empty href={editUrl}>No education records added yet.</Empty>
            )}
          </Section>

          <Section title="Portfolio & Website" icon={Globe} edit={editUrl}>
            {portfolio ? (
              <a
                href={portfolio}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-sm font-medium text-indigo-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-indigo-400 dark:hover:bg-slate-800"
              >
                <span className="break-all">{profile?.portfolioUrl}</span>
                <ExternalLink className="size-4 shrink-0" />
              </a>
            ) : (
              <Empty href={editUrl}>
                Add a link to your work or personal website.
              </Empty>
            )}
          </Section>

          <EmployeeReviewsSection key={data.id} employeeId={data.id} />
        </div>

        <aside className="min-w-0 space-y-6">
          <section className={card + " p-5"}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Profile Completion
              </h2>
              <span className="text-2xl font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                {completion}%
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {completed && completion === 100
                ? "Your required career information is complete."
                : "Complete the required profile information."}
            </p>
            <div
              role="progressbar"
              aria-label="Required profile information"
              aria-valuenow={completion}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
            <ul className="mt-5 space-y-3">
              {checklist.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                >
                  {item.complete ? (
                    <CheckCircle2 className="size-[18px] shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="size-[18px] shrink-0 text-slate-300 dark:text-slate-600" />
                  )}
                  {item.label}
                  <span className="sr-only">
                    {item.complete ? "Completed" : "Missing"}
                  </span>
                </li>
              ))}
            </ul>
            <Link href={editUrl} className={primaryButton + " mt-5 w-full"}>
              {completed && completion === 100
                ? "Update Profile"
                : "Complete Profile"}
              <ArrowRight className="size-4" />
            </Link>
          </section>

          <Section title="Account Information" icon={UserRound}>
            <dl className="space-y-4">
              <Detail icon={Mail} label="Email Address" value={data.email} />
              <Detail icon={Phone} label="Phone Number" value={data.phone} />
              <Detail
                icon={CalendarDays}
                label="Date of Birth"
                value={date(profile?.dateOfBirth, true)}
              />
              <Detail
                icon={MapPin}
                label="District"
                value={profile?.district}
              />
              <Detail icon={MapPin} label="Address" value={profile?.address} />
              <Detail
                icon={Clock}
                label="Availability"
                value={availability(profile?.availability)}
              />
            </dl>
          </Section>

          <Section title="My Resumes" icon={FileText}>
            {resumes.length ? (
              <div className="space-y-3">
                {resumes.map((resume) => {
                  const file = getResumeFileUrl(resume.fileUrl);
                  const href = safeHttpUrl(file) || assetUrl(file);
                  return (
                    <div
                      key={resume.id}
                      className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <FileText className="mt-0.5 size-5 shrink-0 text-indigo-600" />
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold text-slate-900 dark:text-white">
                            {resume.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {date(resume.createdAt)}
                          </p>
                        </div>
                        {resume.isDefault && (
                          <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            Default
                          </span>
                        )}
                      </div>
                      {href ? (
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          View resume <ExternalLink className="size-3.5" />
                        </a>
                      ) : (
                        <p className="mt-2 text-xs text-slate-500">
                          Resume file unavailable
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty>No resumes uploaded yet.</Empty>
            )}
          </Section>
        </aside>
      </div>
    </main>
  );
}
