"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BriefcaseBusiness,
  ExternalLink,
  Eye,
  Loader2,
  MapPin,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import { toast } from "sonner";

import DeleteSkillButton from "@/components/skills/DeleteSkillButton";
import SkillServiceThumbnail from "@/components/skills/SkillServiceThumbnail";
import SkillStatusBadge from "@/components/skills/SkillStatusBadge";
import { useAuthStore } from "@/modules/auth/auth.store";
import skillApi from "@/modules/skills/skill.api";
import { useSkillStore } from "@/modules/skills/skill.store";
import {
  canDeleteSkill,
  canEditSkill,
  canPauseSkill,
  canResumeSkill,
  canSubmitSkill,
  formatSkillDate,
  formatSkillPrice,
  formatWorkLocation,
  normalizeWorkLocations,
  getSkillHref,
  SKILL_STATUSES,
  SKILL_STATUS_LABELS,
  SKILL_WORK_MODE_LABELS,
} from "@/modules/skills/skill.constants";
import type { SkillService, SkillStatus } from "@/modules/skills/skill.types";

const BASE_URL = "/dashboard/employee/my-skills";
const CREATE_URL = BASE_URL + "/create";

type FilterStatus = "ALL" | SkillStatus;
type Action = "submit" | "pause" | "resume";
const FILTERS: readonly FilterStatus[] = ["ALL", ...SKILL_STATUSES];

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500";
const primaryClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

const ACTIONS = {
  submit: {
    label: "Submit",
    success: "Service submitted for admin review.",
    question: "Submit this service for admin review?",
  },
  pause: {
    label: "Pause",
    success: "Service paused.",
    question: "Pause this service? It will be hidden from the marketplace.",
  },
  resume: {
    label: "Resume",
    success: "Service resumed.",
    question: "Resume this service and make it publicly available again?",
  },
} as const;

function actionAllowed(action: Action, status: SkillStatus) {
  if (action === "submit") return canSubmitSkill(status);
  if (action === "pause") return canPauseSkill(status);
  return canResumeSkill(status);
}

function serviceTitle(skill: SkillService) {
  return skill.title.trim() || "Untitled service";
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  if (value == null || value === "") return null;
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-sm font-semibold text-slate-800">
        {value}
      </dd>
    </div>
  );
}

function TextList({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <section>
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-600">
        {items.map((item, index) => (
          <li key={index} className="break-words">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function externalUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function ServicePreview({
  skill,
  onClose,
}: {
  skill: SkillService;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const title = serviceTitle(skill);
  const workLocations = normalizeWorkLocations(
    skill.workLocations,
    skill.district,
    skill.location,
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    // React removes the native dialog on unmount; the browser restores focus.
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="service-preview-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-6">
        <h2 id="service-preview-title" className="text-lg font-bold">
          Service Details
        </h2>
        <button
          type="button"
          aria-label="Close details"
          onClick={() => dialogRef.current?.close()}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        >
          <X size={20} />
        </button>
      </div>
      <div className="space-y-5 p-5 sm:p-6">
        <div className="aspect-video overflow-hidden rounded-xl bg-slate-100">
          <SkillServiceThumbnail
            src={skillApi.resolveAssetUrl(skill.coverImageUrl)}
            alt={title}
          />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SkillStatusBadge status={skill.status} />
            {skill.category && (
              <span className="text-sm text-slate-500">{skill.category}</span>
            )}
          </div>
          <h3 className="mt-3 break-words text-xl font-bold">{title}</h3>
          <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
            {skill.description || "No description added."}
          </p>
        </div>
        <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          <InfoItem label="Pricing" value={formatSkillPrice(skill)} />
          <InfoItem
            label="Work Mode"
            value={
              skill.workMode ? SKILL_WORK_MODE_LABELS[skill.workMode] : null
            }
          />
          <InfoItem label="Delivery Days" value={skill.deliveryDays} />
          <InfoItem label="Availability" value={skill.availability} />
          <InfoItem label="Created" value={formatSkillDate(skill.createdAt)} />
          <InfoItem label="Updated" value={formatSkillDate(skill.updatedAt)} />
        </dl>
        <TextList title="Skills" items={skill.skills} />
        <TextList title="Work Experience" items={skill.experience} />
        <TextList title="Educational Qualifications" items={skill.education} />
        {workLocations.length > 0 && (
          <section>
            <h3 className="text-sm font-bold text-slate-900">Work Locations</h3>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {workLocations.map((item, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 rounded-xl border border-slate-200 p-3 text-sm text-slate-700"
                >
                  <MapPin
                    size={16}
                    className="mt-0.5 shrink-0 text-indigo-600"
                  />
                  <span className="min-w-0 break-words">
                    {formatWorkLocation(item)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <TextList title="Languages" items={skill.languages} />
        <TextList title="Requirements" items={skill.requirements} />
        <TextList title="Deliverables" items={skill.deliverables} />
        <TextList title="Included Items" items={skill.includedItems} />
        {!!skill.portfolioItems?.length && (
          <section>
            <h3 className="text-sm font-bold">Portfolio</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {skill.portfolioItems.map((item) => {
                const projectUrl = externalUrl(item.projectUrl);
                return (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    {item.imageUrl && (
                      <div className="aspect-video overflow-hidden bg-slate-50">
                        <SkillServiceThumbnail
                          src={skillApi.resolveAssetUrl(item.imageUrl)}
                          alt={item.title}
                        />
                      </div>
                    )}
                    <div className="p-4">
                      <p className="break-words text-sm font-semibold">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-slate-500">
                          {item.description}
                        </p>
                      )}
                      {projectUrl && (
                        <a
                          href={projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          View Project <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
        {skill.status === "REJECTED" && skill.rejectionReason && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Admin Feedback</p>
            <p className="mt-1 whitespace-pre-wrap break-words">
              {skill.rejectionReason}
            </p>
          </div>
        )}
        {skill.status === "APPROVED" && (
          <Link href={getSkillHref(skill)} className={primaryClass}>
            View Public Service <ExternalLink size={15} />
          </Link>
        )}
      </div>
    </dialog>
  );
}

function MySkillsWorkspace({ userId }: { userId: string }) {
  const records = useSkillStore((state) => state.mySkills);
  const loading = useSkillStore((state) => state.mySkillsLoading);
  const loadError = useSkillStore((state) => state.mySkillsError);
  const submitting = useSkillStore((state) => state.submitting);
  const fetchMySkills = useSkillStore((state) => state.fetchMySkills);
  const [loaded, setLoaded] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ id: string; action: Action } | null>(null);
  const actionRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    void fetchMySkills().then(
      () => {
        if (!cancelled) {
          setLoaded(true);
          setFailed(false);
        }
      },
      () => {
        if (!cancelled) setFailed(true);
      },
    );

    return () => {
      cancelled = true;
    };
  }, [fetchMySkills, attempt]);

  function refresh() {
    setFailed(false);
    setAttempt((value) => value + 1);
  }

  // Never display data cached for another employee.
  const mySkills = useMemo(
    () => records.filter((skill) => skill.userId === userId),
    [records, userId],
  );
  const counts = useMemo(() => {
    const result: Record<FilterStatus, number> = {
      ALL: mySkills.length,
      DRAFT: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      PAUSED: 0,
    };
    for (const skill of mySkills) result[skill.status]++;
    return result;
  }, [mySkills]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return mySkills.filter(
      (skill) =>
        (statusFilter === "ALL" || skill.status === statusFilter) &&
        (!query ||
          [
            serviceTitle(skill),
            skill.category,
            skill.description,
            ...skill.skills,
            ...skill.experience,
            ...skill.education,
            ...skill.languages,
            ...normalizeWorkLocations(
              skill.workLocations,
              skill.district,
              skill.location,
            ).map(formatWorkLocation),
          ].some((value) => value.toLowerCase().includes(query))),
    );
  }, [mySkills, search, statusFilter]);

  const preview = mySkills.find((item) => item.id === selectedId);
  const disabled = submitting || loading || Boolean(busy) || failed;

  async function runAction(action: Action, id: string) {
    if (disabled || actionRef.current) return;

    const state = useSkillStore.getState();
    const skill = state.mySkills.find(
      (item) => item.id === id && item.userId === userId,
    );
    if (!skill || state.submitting || !actionAllowed(action, skill.status))
      return;
    if (!window.confirm(ACTIONS[action].question)) return;

    actionRef.current = true;
    setBusy({ id, action });
    try {
      if (action === "submit") await state.submitSkill(id);
      else if (action === "pause") await state.pauseSkill(id);
      else await state.resumeSkill(id);

      toast.success(ACTIONS[action].success);
    } catch (error) {
      toast.error(
        useSkillStore.getState().error ||
          (error instanceof Error
            ? error.message
            : "Action failed. Please try again."),
      );
    } finally {
      actionRef.current = false;
      setBusy(null);
    }
  }

  function actionButton(skill: SkillService, action: Action) {
    if (!actionAllowed(action, skill.status)) return null;
    const Icon = action === "submit" ? Send : action === "pause" ? Pause : Play;
    const active = busy?.id === skill.id && busy.action === action;
    const label =
      action === "submit" && skill.status === "REJECTED"
        ? "Resubmit"
        : ACTIONS[action].label;

    return (
      <button
        type="button"
        disabled={disabled}
        aria-busy={active}
        onClick={() => void runAction(action, skill.id)}
        className={buttonClass}
      >
        {active ? (
          <Loader2 size={15} className="animate-spin" />
        ) : (
          <Icon size={15} />
        )}
        {active ? "Please wait..." : label}
      </button>
    );
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600">
            <BriefcaseBusiness size={24} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Skill Services
            </h1>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Manage your services and track their approval status.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={loading || submitting || Boolean(busy)}
            onClick={refresh}
            className={buttonClass}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
            Refresh
          </button>
          <Link href={CREATE_URL} className={primaryClass}>
            <Plus size={18} /> Create Service
          </Link>
        </div>
      </header>

      {loaded && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                type="button"
                key={status}
                aria-pressed={active}
                onClick={() => setStatusFilter(status)}
                className={`rounded-xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-indigo-500 ${active ? "border-indigo-300 bg-indigo-50" : "border-slate-200 bg-white hover:border-indigo-200"}`}
              >
                <p className="text-xs font-semibold text-slate-600">
                  {status === "ALL"
                    ? "All Services"
                    : SKILL_STATUS_LABELS[status]}
                </p>
                <p
                  className={`mt-2 text-2xl font-bold tabular-nums ${active ? "text-indigo-700" : "text-slate-900"}`}
                >
                  {counts[status]}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex min-w-[180px] flex-1 items-center gap-3 rounded-lg border border-slate-200 px-3 focus-within:border-indigo-500">
          <Search
            size={18}
            className="shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search your services"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your services..."
            className="h-11 w-full min-w-0 bg-transparent text-sm outline-none"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as FilterStatus)
          }
          className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
        >
          {FILTERS.map((status) => (
            <option key={status} value={status}>
              {status === "ALL" ? "All Statuses" : SKILL_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </div>

      {failed && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <p className="flex items-center gap-2">
            <AlertCircle size={18} /> {loadError || "Unable to load services."}
          </p>
          <button
            type="button"
            onClick={refresh}
            disabled={loading}
            className="font-semibold underline disabled:opacity-50"
          >
            Try Again
          </button>
        </div>
      )}

      {!loaded && !failed ? (
        <div role="status" className="space-y-3" aria-label="Loading services">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              key={index}
              className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : !loaded ? null : (
        <>
          <p aria-live="polite" className="text-sm text-slate-500">
            {loading
              ? "Refreshing services..."
              : `Showing ${filtered.length} of ${mySkills.length} services`}
          </p>
          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center sm:p-14">
              <BriefcaseBusiness
                size={32}
                className="mx-auto text-indigo-400"
              />
              <h2 className="mt-4 font-bold text-slate-900">
                {mySkills.length ? "No matching services" : "No services yet"}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                {mySkills.length
                  ? "Try changing your search or status filter."
                  : "Create your first service to showcase your skills."}
              </p>
              {mySkills.length ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("ALL");
                  }}
                  className={`mt-5 ${buttonClass}`}
                >
                  Reset Filters
                </button>
              ) : (
                <Link href={CREATE_URL} className={`mt-5 ${primaryClass}`}>
                  <Plus size={16} /> Create Service
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((skill) => (
                <article
                  key={skill.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex flex-col sm:flex-row">
                    <div className="group relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-slate-100 sm:aspect-auto sm:w-48 lg:w-56">
                      <SkillServiceThumbnail
                        src={skillApi.resolveAssetUrl(skill.coverImageUrl)}
                        alt={serviceTitle(skill)}
                      />
                    </div>
                    <div className="min-w-0 flex-1 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <SkillStatusBadge status={skill.status} />
                          {skill.category && (
                            <span className="text-xs font-medium text-indigo-600">
                              {skill.category}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatSkillDate(skill.createdAt)}
                        </span>
                      </div>
                      <h2 className="mt-3 break-words text-lg font-bold text-slate-900">
                        {serviceTitle(skill)}
                      </h2>
                      <p className="mt-1 line-clamp-2 break-words text-sm leading-6 text-slate-500">
                        {skill.description || "No description added yet."}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {skill.skills.slice(0, 4).map((item, index) => (
                          <span
                            key={index}
                            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600"
                          >
                            {item}
                          </span>
                        ))}
                        {skill.skills.length > 4 && (
                          <span className="px-2 py-1 text-xs text-slate-500">
                            +{skill.skills.length - 4} more
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
                        <span className="text-sm font-bold text-slate-900">
                          {formatSkillPrice(skill)}
                        </span>
                        {skill.workMode && (
                          <span className="inline-flex items-center gap-1">
                            <BriefcaseBusiness size={14} />{" "}
                            {SKILL_WORK_MODE_LABELS[skill.workMode]}
                          </span>
                        )}
                        {normalizeWorkLocations(
                          skill.workLocations,
                          skill.district,
                          skill.location,
                        ).map((item, index) => (
                          <span
                            key={index}
                            className="inline-flex min-w-0 items-start gap-1"
                          >
                            <MapPin size={14} className="shrink-0" />
                            <span className="break-words">
                              {formatWorkLocation(item)}
                            </span>
                          </span>
                        ))}
                        {skill._count && (
                          <span>{skill._count.hireRequests} hire requests</span>
                        )}
                      </div>

                      {skill.status === "REJECTED" && skill.rejectionReason && (
                        <p className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">
                          <strong>Admin feedback:</strong>{" "}
                          {skill.rejectionReason}
                        </p>
                      )}
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                        <button
                          type="button"
                          className={buttonClass}
                          onClick={() => setSelectedId(skill.id)}
                        >
                          <Eye size={15} /> View
                        </button>
                        {canEditSkill(skill.status) &&
                          !submitting &&
                          !loading &&
                          !failed && (
                            <Link
                              href={`${BASE_URL}/${encodeURIComponent(skill.id)}/edit`}
                              className={buttonClass}
                            >
                              <Pencil size={15} /> Edit
                            </Link>
                          )}
                        {actionButton(skill, "submit")}
                        {actionButton(skill, "pause")}
                        {actionButton(skill, "resume")}
                        {canDeleteSkill(skill.status) && (
                          <DeleteSkillButton
                            id={skill.id}
                            title={serviceTitle(skill)}
                            status={skill.status}
                            disabled={disabled}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {loaded && preview && (
        <ServicePreview
          key={preview.id}
          skill={preview}
          onClose={() => setSelectedId(null)}
        />
      )}
    </section>
  );
}

export default function MySkillsPage() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isInitialized) {
    return (
      <div
        role="status"
        className="rounded-xl bg-white p-10 text-center text-sm text-slate-500"
      >
        <Loader2
          size={26}
          className="mx-auto mb-3 animate-spin text-indigo-600"
        />{" "}
        Loading your account...
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== "EMPLOYEE" || !user.id) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-slate-200 bg-white p-10 text-center"
      >
        <h1 className="font-bold text-slate-900">Employee account required</h1>
        <p className="mt-2 text-sm text-slate-500">
          Sign in as an employee to manage your services.
        </p>
        <Link
          href={isAuthenticated ? "/dashboard" : "/login"}
          className={`mt-5 ${primaryClass}`}
        >
          {isAuthenticated ? "Go to Dashboard" : "Sign in"}
        </Link>
      </div>
    );
  }

  return <MySkillsWorkspace key={user.id} userId={user.id} />;
}
