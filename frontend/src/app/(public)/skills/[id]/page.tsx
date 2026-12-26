"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  Clock3,
  ExternalLink,
  GraduationCap,
  Loader2,
  MapPin,
  Wallet,
} from "lucide-react";

import HireRequestButton from "@/components/hire-requests/HireRequestButton";
import SkillServiceThumbnail from "@/components/skills/SkillServiceThumbnail";
import SkillStatusBadge from "@/components/skills/SkillStatusBadge";
import { useAuthStore } from "@/modules/auth/auth.store";
import skillApi from "@/modules/skills/skill.api";
import {
  formatSkillDate,
  formatSkillPrice,
  formatWorkLocation,
  normalizeWorkLocations,
  SKILL_PRICING_LABELS,
  SKILL_WORK_MODE_LABELS,
} from "@/modules/skills/skill.constants";
import type { SkillService } from "@/modules/skills/skill.types";

type LoadResult =
  | { kind: "loading" }
  | { kind: "ready"; skill: SkillService }
  | { kind: "not-found" }
  | { kind: "error" };

const primaryClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500";
const panelClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7";

function safeExternalUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function DetailRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value == null || value === "") return null;
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-semibold text-slate-800">
        {value}
      </dd>
    </div>
  );
}

function ListSection({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <section className={panelClass}>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <ul className="mt-4 space-y-3">
        {items.map((item, index) => (
          <li
            key={index}
            className="flex items-start gap-3 text-sm leading-6 text-slate-600"
          >
            <Check
              size={17}
              aria-hidden="true"
              className="mt-1 shrink-0 text-indigo-600"
            />
            <span className="min-w-0 whitespace-pre-wrap break-words">
              {item}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LoadingDetails() {
  return (
    <div
      role="status"
      aria-label="Loading service details"
      className="mx-auto max-w-7xl space-y-5 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <div className="aspect-video animate-pulse rounded-2xl bg-slate-200" />
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        </div>
        <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}

function LoadFailure({
  notFound,
  onRetry,
}: {
  notFound: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div
        role="alert"
        className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <AlertCircle size={28} aria-hidden="true" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          {notFound ? "Service not available" : "Unable to load service"}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {notFound
            ? "This service may have been removed or is not currently approved."
            : "There was a problem loading this service. Please try again."}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {!notFound && (
            <button type="button" onClick={onRetry} className={primaryClass}>
              Try Again
            </button>
          )}
          <Link
            href="/skills"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft size={16} /> Browse Services
          </Link>
        </div>
      </div>
    </div>
  );
}

function HirePanel({ skill }: { skill: SkillService }) {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isOwner = isAuthenticated && user?.id === skill.userId;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <p className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <Wallet size={17} /> Service Price
        </p>
        <p className="mt-2 break-words text-3xl font-extrabold tracking-tight text-slate-900">
          {formatSkillPrice(skill)}
        </p>
        <dl className="mt-5 space-y-3">
          <DetailRow
            label="Pricing type"
            value={
              skill.pricingType ? SKILL_PRICING_LABELS[skill.pricingType] : null
            }
          />
          <DetailRow
            label="Delivery"
            value={
              skill.deliveryDays != null
                ? `${skill.deliveryDays} ${skill.deliveryDays === 1 ? "day" : "days"}`
                : null
            }
          />
          <DetailRow
            label="Work mode"
            value={
              skill.workMode ? SKILL_WORK_MODE_LABELS[skill.workMode] : null
            }
          />
          <DetailRow label="Availability" value={skill.availability} />
        </dl>
      </div>
      <div className="p-5 sm:p-6">
        <h2 className="font-bold text-slate-900">
          {isOwner ? "Your Service" : "Hire this professional"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          {isOwner
            ? "Manage your service and review its information."
            : "Send a hire request to discuss your requirements with the service provider."}
        </p>
        <div className="mt-5">
          {!isInitialized ? (
            <div
              role="status"
              className="flex items-center gap-2 text-sm text-slate-500"
            >
              <Loader2 size={17} className="animate-spin text-indigo-600" />{" "}
              Checking account...
            </div>
          ) : isOwner ? (
            <Link
              href="/dashboard/employee/my-skills"
              className={`w-full ${primaryClass}`}
            >
              Manage My Services <ArrowRight size={16} />
            </Link>
          ) : !isAuthenticated || !user ? (
            <Link href="/login" className={`w-full ${primaryClass}`}>
              Login to Hire <ArrowRight size={16} />
            </Link>
          ) : user.role === "CLIENT" && Boolean(user.id) ? (
            <HireRequestButton
              key={`${user.id}:${skill.id}`}
              skillServiceId={skill.id}
              serviceTitle={skill.title}
            />
          ) : (
            <p className="rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600">
              Only client accounts can send hire requests.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function ServiceContent({ skill }: { skill: SkillService }) {
  const title = skill.title.trim() || "Skill Service";
  const providerName = skill.user?.name?.trim() || "Professional";
  const profile = skill.user?.profile;
  const locations = normalizeWorkLocations(
    skill.workLocations,
    skill.district,
    skill.location,
  )
    .map(formatWorkLocation)
    .filter(Boolean);
  const primaryLocation = locations[0];
  const portfolioUrl = safeExternalUrl(profile?.portfolioUrl);

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
      <Link
        href="/skills"
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to Marketplace
      </Link>

      <header className="mb-6 mt-6">
        <div className="flex flex-wrap items-center gap-3">
          {skill.category && (
            <span className="text-sm font-semibold text-indigo-600">
              {skill.category}
            </span>
          )}
          <SkillStatusBadge status={skill.status} />
        </div>
        <h1 className="mt-3 break-words text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          {title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
          <span className="inline-flex items-center gap-2">
            <BriefcaseBusiness size={16} /> {providerName}
          </span>
          {primaryLocation && (
            <span
              className="inline-flex min-w-0 items-center gap-2"
              title={locations.join(" • ")}
            >
              <MapPin size={16} className="shrink-0" aria-hidden="true" />
              <span className="break-words">{primaryLocation}</span>
              {locations.length > 1 && (
                <span className="shrink-0 rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700">
                  +{locations.length - 1} more
                </span>
              )}
            </span>
          )}
          {skill.publishedAt && (
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={16} /> Published{" "}
              {formatSkillDate(skill.publishedAt)}
            </span>
          )}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0 space-y-5">
          <div className="aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <SkillServiceThumbnail
              src={skillApi.resolveAssetUrl(skill.coverImageUrl)}
              alt={title}
              loading="eager"
            />
          </div>

          <section className={panelClass}>
            <h2 className="text-lg font-bold text-slate-900">
              About This Service
            </h2>
            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 sm:text-base">
              {skill.description}
            </p>
            {!!skill.skills.length && (
              <div className="mt-6 border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900">
                  Skills & Expertise
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {skill.skills.map((item, index) => (
                    <span
                      key={index}
                      className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {(skill.experience.length > 0 ||
            skill.education.length > 0 ||
            locations.length > 0) && (
            <section className={panelClass}>
              <h2 className="text-lg font-bold text-slate-900">
                Professional Information
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {[
                  {
                    title: "Work Experience",
                    icon: BriefcaseBusiness,
                    items: skill.experience,
                  },
                  {
                    title: "Educational Qualifications",
                    icon: GraduationCap,
                    items: skill.education,
                  },
                  { title: "Work Locations", icon: MapPin, items: locations },
                ]
                  .filter(({ items }) => items.length > 0)
                  .map(({ title, icon: Icon, items }) => (
                    <div
                      key={title}
                      className="min-w-0 rounded-xl bg-slate-50 p-4"
                    >
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <Icon
                          size={17}
                          className="shrink-0 text-indigo-600"
                          aria-hidden="true"
                        />
                        {title}
                      </h3>
                      <ul className="mt-3 space-y-2">
                        {items.map((item, index) => (
                          <li
                            key={index}
                            className="flex items-start gap-2 text-sm leading-6 text-slate-600"
                          >
                            <Check
                              size={15}
                              className="mt-1 shrink-0 text-indigo-600"
                              aria-hidden="true"
                            />
                            <span className="min-w-0 whitespace-pre-wrap break-words">
                              {item}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            </section>
          )}

          <ListSection
            title="What You Will Receive"
            items={skill.deliverables}
          />
          <ListSection title="Included Items" items={skill.includedItems} />
          <ListSection
            title="Requirements from the Client"
            items={skill.requirements}
          />
          {skill.languages.length > 0 && (
            <section className={panelClass}>
              <h2 className="text-lg font-bold text-slate-900">Languages</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {skill.languages.map((language, index) => (
                  <li
                    key={index}
                    className="max-w-full break-words rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700"
                  >
                    {language}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!!skill.portfolioItems?.length && (
            <section className={panelClass}>
              <h2 className="text-lg font-bold text-slate-900">
                Service Portfolio
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {skill.portfolioItems.map((item) => {
                  const projectUrl = safeExternalUrl(item.projectUrl);
                  return (
                    <article
                      key={item.id}
                      className="group overflow-hidden rounded-xl border border-slate-200"
                    >
                      {item.imageUrl && (
                        <div className="aspect-video overflow-hidden bg-slate-100">
                          <SkillServiceThumbnail
                            src={skillApi.resolveAssetUrl(item.imageUrl)}
                            alt={item.title}
                          />
                        </div>
                      )}
                      <div className="p-4">
                        <h3 className="break-words text-sm font-bold text-slate-900">
                          {item.title}
                        </h3>
                        {item.description && (
                          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-500">
                            {item.description}
                          </p>
                        )}
                        {projectUrl && (
                          <a
                            href={projectUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
                          >
                            View Project <ExternalLink size={14} />
                          </a>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <aside className="min-w-0 space-y-5 lg:sticky lg:top-24">
          <HirePanel skill={skill} />
          <section className={panelClass}>
            <h2 className="text-base font-bold text-slate-900">
              Service Provider
            </h2>
            <div className="mt-4 flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-100 text-lg font-bold text-indigo-700">
                {skill.user?.avatarUrl ? (
                  <SkillServiceThumbnail
                    src={skillApi.resolveAssetUrl(skill.user.avatarUrl)}
                    alt={providerName}
                  />
                ) : (
                  providerName.charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <p className="break-words text-sm font-bold text-slate-900">
                  {providerName}
                </p>
                {profile?.headline && (
                  <p className="mt-1 break-words text-xs leading-5 text-slate-500">
                    {profile.headline}
                  </p>
                )}
              </div>
            </div>
            {profile?.district && (
              <p className="mt-4 flex items-center gap-2 text-sm text-slate-600">
                <MapPin size={16} className="shrink-0" /> {profile.district}
              </p>
            )}
            {profile?.availability && (
              <p className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                <Clock3 size={16} className="shrink-0" />{" "}
                {profile.availability.replace(/_/g, " ")}
              </p>
            )}
            {portfolioUrl && (
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:underline"
              >
                Provider Portfolio <ExternalLink size={14} />
              </a>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function SkillDetailsContent({ id }: { id: string }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    void skillApi.getSkill(id).then(
      (skill) => {
        if (cancelled) return;
        setResult(
          skill.status === "APPROVED"
            ? { kind: "ready", skill }
            : { kind: "not-found" },
        );
      },
      (error: unknown) => {
        if (cancelled) return;
        setResult(
          axios.isAxiosError(error) && error.response?.status === 404
            ? { kind: "not-found" }
            : { kind: "error" },
        );
      },
    );

    return () => {
      cancelled = true;
    };
  }, [id, attempt]);

  function retry() {
    setResult({ kind: "loading" });
    setAttempt((value) => value + 1);
  }

  if (result.kind === "loading") return <LoadingDetails />;
  if (result.kind !== "ready")
    return (
      <LoadFailure notFound={result.kind === "not-found"} onRetry={retry} />
    );
  return <ServiceContent skill={result.skill} />;
}

export default function SkillDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const hydrate = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    if (!useAuthStore.getState().isInitialized)
      void hydrate().catch(() => undefined);
  }, [hydrate]);

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      {id ? (
        <SkillDetailsContent key={id} id={id} />
      ) : (
        <LoadFailure notFound onRetry={() => undefined} />
      )}
    </main>
  );
}
