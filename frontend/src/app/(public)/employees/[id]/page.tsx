"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  AlertCircle,
  Loader2,
  MapPin,
  BriefcaseBusiness,
  GraduationCap,
  Globe,
  ExternalLink,
  RefreshCw,
} from "lucide-react";

import {
  profileApi,
  type PublicProfileResponse,
} from "@/modules/profile/profile.api";
import { getReviewerInitials } from "@/modules/employee-reviews/employee-review.constants";
import EmployeeReviewsSection, {
  EmployeeRatingBadge,
} from "@/components/employee-reviews/EmployeeReviewsSection";

function safeHttpUrl(value?: string | null, base?: string): string {
  if (!value?.trim()) return "";
  try {
    const url = base ? new URL(value.trim(), base) : new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function getAvatarUrl(value?: string | null): string {
  try {
    const origin = new URL(
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1",
    ).origin;
    return safeHttpUrl(value, origin);
  } catch {
    return "";
  }
}

function asText(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : "";
}

function records(value: unknown): Record<string, unknown>[] {
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(value)) {
    value = value && typeof value === "object" ? [value] : [];
  }
  return (value as unknown[]).filter(
    (item): item is Record<string, unknown> =>
      Boolean(item) && typeof item === "object" && !Array.isArray(item),
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-4 text-lg font-bold text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function Records({
  value,
  kind,
}: {
  value: unknown;
  kind: "education" | "experience";
}) {
  const items = records(value);
  const education = kind === "education";
  if (!items.length) {
    return <p className="text-sm text-slate-500">No information provided.</p>;
  }
  return (
    <div className="space-y-4">
      {items.map((item, index) => {
        const title = education
          ? asText(item.degree)
          : asText(item.position ?? item.jobTitle);
        const subtitle = education
          ? [
              asText(item.institution),
              asText(item.fieldOfStudy ?? item.department),
            ]
              .filter(Boolean)
              .join(" · ")
          : [
              asText(item.company),
              asText(item.employmentType).replace(/_/g, " "),
              asText(item.location),
            ]
              .filter(Boolean)
              .join(" · ");
        const start = asText(item.startDate ?? item.startYear);
        const end =
          item.currentlyWorking === true
            ? "Present"
            : asText(item.endDate ?? item.endYear);
        const detail = asText(item.description);
        const Icon = education ? GraduationCap : BriefcaseBusiness;
        return (
          <article
            key={index}
            className="flex items-start gap-3 rounded-xl border border-slate-100 p-4"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Icon size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="break-words text-sm font-semibold text-slate-900">
                {title || "Not specified"}
              </h3>
              {subtitle && (
                <p className="mt-1 break-words text-sm text-slate-600">
                  {subtitle}
                </p>
              )}
              {(start || end) && (
                <p className="mt-1 text-xs text-slate-500">
                  {start || "Not specified"} – {end || "Not specified"}
                </p>
              )}
              {detail && (
                <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
                  {detail}
                </p>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function PublicProfileContent({ employeeId }: { employeeId: string }) {
  const [data, setData] = useState<PublicProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [failedAvatar, setFailedAvatar] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);

    void profileApi
      .getPublicProfile(employeeId)
      .then((result) => {
        if (!active) return;
        if (!result || result.id !== employeeId) {
          throw new Error("Employee profile not found.");
        }
        setData(result);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load employee profile.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [employeeId, attempt]);

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>

        {loading ? (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border bg-white"
          >
            <Loader2 className="size-8 animate-spin text-indigo-600" />
            <p className="text-sm text-slate-500">
              Loading employee profile...
            </p>
          </div>
        ) : error || !data ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
          >
            <AlertCircle size={30} className="mx-auto text-red-600" />
            <h1 className="mt-3 text-lg font-semibold text-red-900">
              Unable to load profile
            </h1>
            <p className="mt-2 text-sm text-red-700">
              {error || "Employee profile not found."}
            </p>
            <button
              type="button"
              onClick={() => setAttempt((n) => n + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-red-700"
            >
              <RefreshCw size={15} /> Try Again
            </button>
          </div>
        ) : (
          (() => {
            const profile = data.profile;
            const avatar = getAvatarUrl(data.avatarUrl);
            const portfolio = safeHttpUrl(profile?.portfolioUrl);
            const skills = Array.isArray(profile?.skills) ? profile.skills : [];

            return (
              <>
                <header className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="h-28 bg-gradient-to-r from-indigo-600 to-violet-600 sm:h-36" />
                  <div className="px-5 pb-6 sm:px-8">
                    <div className="-mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-end">
                      <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-indigo-100 text-3xl font-bold text-indigo-700 shadow">
                        {avatar && avatar !== failedAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={avatar}
                            alt={data.name}
                            className="size-full object-cover"
                            onError={() => setFailedAvatar(avatar)}
                          />
                        ) : (
                          getReviewerInitials(data.name)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h1 className="break-words text-2xl font-bold text-slate-900">
                          {data.name}
                        </h1>
                        <p className="mt-1 text-sm text-slate-600">
                          {profile?.headline || "Professional"}
                        </p>
                        {profile?.district && (
                          <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
                            <MapPin size={15} />
                            {profile.district}
                          </p>
                        )}
                        <div className="mt-3">
                          <EmployeeRatingBadge employeeId={data.id} />
                        </div>
                      </div>
                    </div>
                    {profile?.availability && (
                      <p className="mt-4 text-sm font-medium text-slate-600">
                        Availability: {profile.availability.replace(/_/g, " ")}
                      </p>
                    )}
                  </div>
                </header>

                <Section title="About">
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
                    {profile?.summary || "No introduction provided."}
                  </p>
                </Section>

                <Section title="Skills & Expertise">
                  {skills.length ? (
                    <div className="flex flex-wrap gap-2">
                      {skills.map((skill, index) => (
                        <span
                          key={index}
                          className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500">
                      No skills provided.
                    </p>
                  )}
                </Section>

                <Section title="Education">
                  <Records value={profile?.education} kind="education" />
                </Section>
                <Section title="Work Experience">
                  <Records value={profile?.experience} kind="experience" />
                </Section>

                {portfolio && (
                  <Section title="Portfolio">
                    <a
                      href={portfolio}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-2 break-all text-sm font-semibold text-indigo-600 hover:underline"
                    >
                      <Globe size={16} className="shrink-0" />
                      {portfolio}
                      <ExternalLink size={14} className="shrink-0" />
                    </a>
                  </Section>
                )}

                {/* Public page intentionally excludes contact details, date of birth,
                  home address, draft data and resume links. */}
                <EmployeeReviewsSection employeeId={data.id} />
              </>
            );
          })()
        )}
      </div>
    </main>
  );
}

export default function PublicEmployeeProfilePage() {
  const params = useParams<{ id: string }>();
  const employeeId = params.id;
  if (!employeeId) {
    return (
      <main className="p-8 text-center text-slate-600">
        Invalid employee ID.
      </main>
    );
  }
  return <PublicProfileContent key={employeeId} employeeId={employeeId} />;
}
