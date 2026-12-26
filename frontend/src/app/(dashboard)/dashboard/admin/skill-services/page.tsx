"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ElementType } from "react";

import {
  Search,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Clock3,
  BriefcaseBusiness,
  UserRound,
  MapPin,
  CalendarDays,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
  Loader2,
  AlertCircle,
  FileText,
  Languages,
  PackageCheck,
  Layers3,
  RotateCcw,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  ArrowUpRight,
  Check,
} from "lucide-react";

import { useAdminStore } from "@/modules/admin/admin.store";

import type {
  AdminSkillService,
  AdminSkillServiceStatus,
  SkillServiceListParams,
  ReviewPayload,
} from "@/modules/admin/admin.types";

// ==========================================
// CONSTANTS
// ==========================================

const PAGE_LIMIT = 10;

const STATUS_OPTIONS: {
  value: AdminSkillServiceStatus | "";
  label: string;
}[] = [
  { value: "", label: "All Statuses" },
  { value: "PENDING", label: "Pending Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "DRAFT", label: "Draft" },
  { value: "PAUSED", label: "Paused" },
];

const STATUS_STYLES: Record<AdminSkillServiceStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-600 ring-slate-200",
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  REJECTED: "bg-rose-50 text-rose-700 ring-rose-200",
  PAUSED: "bg-orange-50 text-orange-700 ring-orange-200",
};

const STATUS_LABELS: Record<AdminSkillServiceStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  PAUSED: "Paused",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10";

const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50";

// ==========================================
// HELPERS
// ==========================================

function formatDate(value?: string | null) {
  if (!value) return "N/A";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return new Intl.DateTimeFormat("en-BD", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatPrice(service: AdminSkillService): string {
  const currency = service.currency || "BDT";

  if (service.pricingType === "NEGOTIABLE" || service.isNegotiable) {
    return "Negotiable";
  }

  if (service.pricingType === "HOURLY" && service.hourlyRate != null) {
    return `${currency} ${Number(service.hourlyRate).toLocaleString()} / hr`;
  }

  if (service.pricingType === "FIXED" && service.fixedPrice != null) {
    return `${currency} ${Number(service.fixedPrice).toLocaleString()}`;
  }

  return "Not specified";
}

// ==========================================
// STATUS BADGE
// ==========================================

function StatusBadge({ status }: { status: AdminSkillServiceStatus }) {
  const iconMap: Record<AdminSkillServiceStatus, ElementType> = {
    DRAFT: FileText,
    PENDING: Clock3,
    APPROVED: CheckCircle2,
    REJECTED: XCircle,
    PAUSED: Clock3,
  };

  const Icon = iconMap[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ring-inset ${STATUS_STYLES[status]}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {STATUS_LABELS[status]}
    </span>
  );
}

// ==========================================
// STAT CARD
// ==========================================

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  iconClass,
  accentClass,
}: {
  title: string;
  value: number;
  icon: ElementType;
  description: string;
  iconClass: string;
  accentClass: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div
        className={`absolute right-0 top-0 h-24 w-24 rounded-full opacity-60 blur-2xl ${accentClass}`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{title}</p>

          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value.toLocaleString()}
          </p>

          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}
        >
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}

// ==========================================
// DETAIL ITEM
// ==========================================

function DetailItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: ElementType;
}) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
      <div className="flex items-center gap-2 text-slate-400">
        {Icon && <Icon className="h-3.5 w-3.5" />}
        <p className="text-[10px] font-bold uppercase tracking-wider">
          {label}
        </p>
      </div>

      <p className="mt-2 break-words text-sm font-semibold text-slate-800">
        {value || "N/A"}
      </p>
    </div>
  );
}

// ==========================================
// LIST SECTION
// ==========================================

function ListSection({
  title,
  items,
  icon: Icon,
}: {
  title: string;
  items: string[];
  icon: ElementType;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
          <Icon className="h-4 w-4" />
        </div>

        <h4 className="text-sm font-bold text-slate-800">{title}</h4>
      </div>

      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {items.map((item, index) => (
            <span
              key={`${title}-${index}`}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600"
            >
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">No information provided.</p>
      )}
    </div>
  );
}

// ==========================================
// SERVICE DETAILS MODAL
// ==========================================

function ServiceDetailsModal({
  service,
  onClose,
  onApprove,
  onReject,
  busy,
}: {
  service: AdminSkillService;
  onClose: () => void;
  onApprove: (service: AdminSkillService) => void;
  onReject: (service: AdminSkillService) => void;
  busy: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-details-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
      >
        {/* Modal Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-violet-950 to-indigo-900 px-5 py-6 text-white sm:px-7">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -right-2 -top-12 h-48 w-48 rounded-full border border-white/10" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-200">
                <Sparkles className="h-3.5 w-3.5" />
                Service Review
              </div>

              <h2
                id="service-details-title"
                className="break-words text-xl font-extrabold sm:text-2xl"
              >
                {service.title || "Untitled Service"}
              </h2>

              <p className="mt-2 text-sm text-violet-200">
                {service.category || "Uncategorized"}
              </p>

              <div className="mt-4">
                <StatusBadge status={service.status} />
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              aria-label="Close details"
              className="rounded-xl border border-white/15 bg-white/10 p-2.5 text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-slate-50/70 p-5 sm:p-7">
          {/* Employee Profile */}
          <section className="rounded-2xl border border-violet-100 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-200">
                <UserRound className="h-6 w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-violet-500">
                  Service Provider
                </p>

                <p className="mt-1 truncate font-bold text-slate-900">
                  {service.user?.name || "Unknown Employee"}
                </p>

                <p className="break-all text-xs text-slate-500">
                  {service.user?.email || "No email available"}
                </p>
              </div>

              <div className="rounded-xl bg-violet-50 px-4 py-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wide text-violet-500">
                  Hire Requests
                </p>

                <p className="mt-1 text-xl font-extrabold text-violet-800">
                  {service._count?.hireRequests ?? 0}
                </p>
              </div>
            </div>
          </section>

          {/* Basic Information */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <div className="rounded-lg bg-violet-100 p-2 text-violet-700">
                <BriefcaseBusiness className="h-4 w-4" />
              </div>

              <h3 className="font-bold text-slate-900">Service Information</h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <DetailItem
                label="Category"
                value={service.category || "N/A"}
                icon={Layers3}
              />

              <DetailItem
                label="Pricing"
                value={formatPrice(service)}
                icon={DollarSign}
              />

              <DetailItem
                label="Pricing Type"
                value={service.pricingType || "N/A"}
              />

              <DetailItem label="Work Mode" value={service.workMode || "N/A"} />

              <DetailItem
                label="Experience"
                value={service.experience || "N/A"}
                icon={BriefcaseBusiness}
              />

              <DetailItem
                label="Education"
                value={service.education || "N/A"}
                icon={GraduationCap}
              />

              <DetailItem
                label="District"
                value={service.district || "N/A"}
                icon={MapPin}
              />

              <DetailItem
                label="Location"
                value={service.location || "N/A"}
                icon={MapPin}
              />

              <DetailItem
                label="Delivery Days"
                value={
                  service.deliveryDays
                    ? `${service.deliveryDays} days`
                    : "Not specified"
                }
                icon={Clock3}
              />

              <DetailItem
                label="Availability"
                value={service.availability || "N/A"}
              />

              <DetailItem
                label="Created At"
                value={formatDate(service.createdAt)}
                icon={CalendarDays}
              />
            </div>
          </section>

          {/* Description */}
          <section>
            <div className="mb-3 flex items-center gap-2">
              <div className="rounded-lg bg-indigo-100 p-2 text-indigo-700">
                <FileText className="h-4 w-4" />
              </div>

              <h3 className="font-bold text-slate-900">Description</h3>
            </div>

            <p className="whitespace-pre-wrap break-words rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-600">
              {service.description || "No description provided."}
            </p>
          </section>

          {/* Skills */}
          <ListSection
            title="Skills"
            items={service.skills || []}
            icon={Layers3}
          />

          {/* Requirements */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <ListSection
              title="Requirements"
              items={service.requirements || []}
              icon={FileText}
            />

            <ListSection
              title="Deliverables"
              items={service.deliverables || []}
              icon={PackageCheck}
            />

            <ListSection
              title="What's Included"
              items={service.includedItems || []}
              icon={CheckCircle2}
            />

            <ListSection
              title="Languages"
              items={service.languages || []}
              icon={Languages}
            />
          </div>

          {/* Rejection Reason */}
          {service.rejectionReason && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-2 text-rose-700">
                <AlertCircle className="h-5 w-5" />
                <p className="font-bold">Previous Rejection Reason</p>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-rose-700">
                {service.rejectionReason}
              </p>
            </div>
          )}

          {/* Portfolio */}
          <section>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-700">
                  <PackageCheck className="h-4 w-4" />
                </div>

                <h3 className="font-bold text-slate-900">Portfolio</h3>
              </div>

              <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-600">
                {service.portfolioItems?.length ?? 0} Projects
              </span>
            </div>

            {service.portfolioItems?.length ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {service.portfolioItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-violet-200 hover:shadow-md"
                  >
                    <div className="flex items-start gap-3">
                      <div className="rounded-xl bg-violet-50 p-2.5 text-violet-600">
                        <BriefcaseBusiness className="h-5 w-5" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-bold text-slate-800">
                          {typeof item.title === "string"
                            ? item.title
                            : "Portfolio Project"}
                        </p>

                        {typeof item.description === "string" && (
                          <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-500">
                            {item.description}
                          </p>
                        )}

                        {typeof item.projectUrl === "string" && (
                          <a
                            href={item.projectUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-800"
                          >
                            View Project
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
                No portfolio items added.
              </p>
            )}
          </section>
        </div>

        {/* Modal Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className={`${buttonBase} border border-slate-200 px-5 py-3 text-slate-600 hover:bg-slate-50`}
          >
            Close Details
          </button>

          {service.status === "PENDING" && (
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => onReject(service)}
                disabled={busy}
                className={`${buttonBase} border border-rose-200 bg-rose-50 px-5 py-3 text-rose-700 hover:bg-rose-100`}
              >
                <XCircle className="h-4 w-4" />
                Reject
              </button>

              <button
                type="button"
                onClick={() => onApprove(service)}
                disabled={busy}
                className={`${buttonBase} bg-emerald-600 px-5 py-3 text-white shadow-lg shadow-emerald-200 hover:bg-emerald-700`}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve Service
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MAIN PAGE
// ==========================================

export default function AdminSkillServicesPage() {
  const {
    skillServices,
    skillServicePagination,
    fetchSkillServices,
    reviewSkillService,
    loading,
    updating,
    error,
  } = useAdminStore();

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState<
    AdminSkillServiceStatus | ""
  >("PENDING");

  const [categoryFilter, setCategoryFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");

  const [page, setPage] = useState(1);

  const [selectedService, setSelectedService] =
    useState<AdminSkillService | null>(null);

  const [rejectingService, setRejectingService] =
    useState<AdminSkillService | null>(null);

  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [actionServiceId, setActionServiceId] = useState<string | null>(null);

  const pagination = skillServicePagination;

  // ========================================
  // FETCH SERVICES
  // ========================================

  const loadServices = useCallback(async () => {
    const params: SkillServiceListParams = {
      page,
      limit: PAGE_LIMIT,
    };

    if (search.trim()) params.q = search.trim();
    if (statusFilter) params.status = statusFilter;
    if (categoryFilter.trim()) {
      params.category = categoryFilter.trim();
    }
    if (districtFilter.trim()) {
      params.district = districtFilter.trim();
    }

    try {
      await fetchSkillServices(params);
    } catch {
      // Store handles API errors.
    }
  }, [
    fetchSkillServices,
    page,
    search,
    statusFilter,
    categoryFilter,
    districtFilter,
  ]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  // ========================================
  // STATISTICS
  // ========================================

  const statistics = useMemo(() => {
    const counts: Record<AdminSkillServiceStatus, number> = {
      DRAFT: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      PAUSED: 0,
    };

    for (const service of skillServices) {
      counts[service.status] += 1;
    }

    return counts;
  }, [skillServices]);

  // ========================================
  // SEARCH & FILTERS
  // ========================================

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleResetFilters() {
    setSearchInput("");
    setSearch("");
    setStatusFilter("PENDING");
    setCategoryFilter("");
    setDistrictFilter("");
    setPage(1);
  }

  // ========================================
  // APPROVE SERVICE
  // ========================================

  async function handleApprove(service: AdminSkillService) {
    const confirmed = window.confirm(
      `Approve "${service.title || "this service"}"?\n\nThis service will become visible in the public marketplace.`,
    );

    if (!confirmed) return;

    setActionServiceId(service.id);
    setActionError("");
    setSuccessMessage("");

    const payload: ReviewPayload = {
      decision: "APPROVE",
    };

    try {
      await reviewSkillService(service.id, payload);

      setSelectedService(null);
      setSuccessMessage("Service approved successfully.");

      await loadServices();
    } catch {
      setActionError("Unable to approve this service. Please try again.");
    } finally {
      setActionServiceId(null);
    }
  }

  // ========================================
  // REJECTION MODAL
  // ========================================

  function openRejectModal(service: AdminSkillService) {
    setRejectingService(service);
    setRejectionReason("");
    setActionError("");
  }

  // ========================================
  // REJECT SERVICE
  // ========================================

  async function handleReject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!rejectingService) return;

    const reason = rejectionReason.trim();

    if (reason.length < 5) {
      setActionError(
        "Please provide a rejection reason of at least 5 characters.",
      );
      return;
    }

    setActionServiceId(rejectingService.id);
    setActionError("");
    setSuccessMessage("");

    const payload: ReviewPayload = {
      decision: "REJECT",
      reason,
    };

    try {
      await reviewSkillService(rejectingService.id, payload);

      setRejectingService(null);
      setSelectedService(null);
      setRejectionReason("");
      setSuccessMessage("Service rejected successfully.");

      await loadServices();
    } catch {
      setActionError("Unable to reject this service. Please try again.");
    } finally {
      setActionServiceId(null);
    }
  }

  // ========================================
  // PAGINATION
  // ========================================

  const totalPages = pagination?.totalPages ?? 1;
  const currentPage = pagination?.page ?? page;
  const totalItems = pagination?.total ?? skillServices.length;

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="min-h-screen space-y-6 bg-slate-50/50 pb-8">
      {/* PAGE HEADER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-violet-950 to-indigo-900 px-5 py-7 shadow-xl shadow-violet-950/10 sm:px-8 sm:py-9">
        <div className="absolute -right-16 -top-28 h-80 w-80 rounded-full border border-white/10" />
        <div className="absolute -right-5 -top-20 h-64 w-64 rounded-full border border-white/10" />
        <div className="absolute bottom-0 right-1/4 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administration Workspace
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden h-14 w-14 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-white shadow-lg sm:flex">
                <BriefcaseBusiness className="h-7 w-7" />
              </div>

              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                  Skill Services
                </h1>

                <p className="mt-2 max-w-xl text-sm leading-6 text-violet-200">
                  Review employee services, manage marketplace quality, and
                  approve trusted service listings.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadServices()}
            disabled={loading}
            className={`${buttonBase} shrink-0 border border-white/20 bg-white/10 px-5 py-3 text-white shadow-lg backdrop-blur transition hover:bg-white/20`}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </button>
        </div>

        <div className="relative mt-7 flex flex-wrap gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-violet-100">
            <Clock3 className="h-4 w-4" />
            Pending: {statistics.PENDING}
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-violet-100">
            <CheckCircle2 className="h-4 w-4" />
            Approved: {statistics.APPROVED}
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-violet-100">
            <Layers3 className="h-4 w-4" />
            Results: {totalItems}
          </div>
        </div>
      </section>

      {/* SUCCESS MESSAGE */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 shadow-sm">
          <div className="rounded-full bg-emerald-100 p-2">
            <CheckCircle2 className="h-5 w-5" />
          </div>

          <p className="flex-1 font-semibold">{successMessage}</p>

          <button
            type="button"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
            className="rounded-lg p-1 hover:bg-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ACTION ERROR */}
      {actionError && !rejectingService && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="flex-1">{actionError}</p>

          <button
            type="button"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* STORE ERROR */}
      {error && (
        <div className="flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <p className="flex-1">{error}</p>
        </div>
      )}

      {/* STATISTICS */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Pending Review"
          value={statistics.PENDING}
          icon={Clock3}
          description="Awaiting admin approval"
          iconClass="bg-amber-100 text-amber-700"
          accentClass="bg-amber-200"
        />

        <StatCard
          title="Approved Services"
          value={statistics.APPROVED}
          icon={CheckCircle2}
          description="Approved in current results"
          iconClass="bg-emerald-100 text-emerald-700"
          accentClass="bg-emerald-200"
        />

        <StatCard
          title="Rejected Services"
          value={statistics.REJECTED}
          icon={XCircle}
          description="Services not approved"
          iconClass="bg-rose-100 text-rose-700"
          accentClass="bg-rose-200"
        />

        <StatCard
          title="Total Results"
          value={totalItems}
          icon={TrendingUp}
          description="Matching current filters"
          iconClass="bg-violet-100 text-violet-700"
          accentClass="bg-violet-200"
        />
      </section>

      {/* FILTER PANEL */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-100 p-2.5 text-violet-700">
              <Filter className="h-5 w-5" />
            </div>

            <div>
              <h2 className="font-bold text-slate-900">Search & Filters</h2>

              <p className="mt-0.5 text-xs text-slate-400">
                Find services using multiple criteria
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-violet-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>

        <form onSubmit={handleSearch} className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="xl:col-span-2">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Search Services
              </label>

              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search title, description or skills..."
                  className={`${inputClass} pl-11`}
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Service Status
              </label>

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(
                    event.target.value as AdminSkillServiceStatus | "",
                  );
                  setPage(1);
                }}
                className={inputClass}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                Category
              </label>

              <input
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
                placeholder="e.g. Web Development"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-slate-500">
                District
              </label>

              <input
                value={districtFilter}
                onChange={(event) => setDistrictFilter(event.target.value)}
                placeholder="e.g. Dhaka"
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={loading}
              className={`${buttonBase} bg-violet-600 px-5 py-3 text-white shadow-lg shadow-violet-200 hover:bg-violet-700`}
            >
              <Search className="h-4 w-4" />
              Apply Filters
            </button>

            <p className="text-xs text-slate-400">
              Use the filters to narrow down service listings.
            </p>
          </div>
        </form>
      </section>

      {/* SERVICE LIST */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900">
                Service Listings
              </h2>

              <span className="rounded-full bg-violet-100 px-2.5 py-1 text-[10px] font-bold text-violet-700">
                {totalItems} RESULTS
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              Manage and review employee marketplace services.
            </p>
          </div>

          {loading && (
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-violet-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Updating listings...
            </span>
          )}
        </div>

        {loading && skillServices.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center p-8">
            <div className="rounded-2xl bg-violet-50 p-4">
              <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
            </div>

            <p className="mt-4 font-semibold text-slate-700">
              Loading services
            </p>

            <p className="mt-1 text-sm text-slate-400">
              Please wait while we retrieve the listings.
            </p>
          </div>
        ) : skillServices.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center p-8 text-center">
            <div className="rounded-2xl bg-slate-100 p-5">
              <BriefcaseBusiness className="h-9 w-9 text-slate-400" />
            </div>

            <h3 className="mt-4 text-lg font-bold text-slate-800">
              No services found
            </h3>

            <p className="mt-1 max-w-sm text-sm leading-6 text-slate-400">
              No services match your current search criteria. Try changing the
              filters.
            </p>

            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* DESKTOP TABLE */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50">
                  <tr className="border-y border-slate-100 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    <th className="px-6 py-4">Service</th>
                    <th className="px-5 py-4">Employee</th>
                    <th className="px-5 py-4">Pricing</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Created</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {skillServices.map((service) => (
                    <tr
                      key={service.id}
                      className="group transition hover:bg-violet-50/40"
                    >
                      <td className="max-w-[260px] px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700">
                            <BriefcaseBusiness className="h-5 w-5" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {service.title || "Untitled Service"}
                            </p>

                            <p className="mt-1 truncate text-xs text-slate-400">
                              {service.category || "Uncategorized"}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-5">
                        <p className="text-sm font-semibold text-slate-700">
                          {service.user?.name || "Unknown"}
                        </p>

                        <p className="mt-1 max-w-[180px] truncate text-xs text-slate-400">
                          {service.user?.email || "No email"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <p className="text-sm font-bold text-slate-800">
                          {formatPrice(service)}
                        </p>

                        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                          {service.pricingType || "Not specified"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex items-center gap-1.5 text-sm text-slate-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          {service.district || "Not specified"}
                        </div>

                        <p className="mt-1 pl-5 text-[10px] font-semibold text-slate-400">
                          {service.workMode || "N/A"}
                        </p>
                      </td>

                      <td className="px-5 py-5">
                        <StatusBadge status={service.status} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-5 text-xs font-medium text-slate-500">
                        {formatDate(service.createdAt)}
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedService(service)}
                            title="View Details"
                            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 transition hover:border-violet-200 hover:bg-violet-50 hover:text-violet-700"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {service.status === "PENDING" && (
                            <>
                              <button
                                type="button"
                                disabled={updating || actionServiceId !== null}
                                onClick={() => void handleApprove(service)}
                                title="Approve Service"
                                className="rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-40"
                              >
                                {actionServiceId === service.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Check className="h-4 w-4" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={updating || actionServiceId !== null}
                                onClick={() => openRejectModal(service)}
                                title="Reject Service"
                                className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-rose-600 transition hover:bg-rose-100 disabled:opacity-40"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* MOBILE CARDS */}
            <div className="grid grid-cols-1 gap-4 bg-slate-50/50 p-4 lg:hidden">
              {skillServices.map((service) => (
                <article
                  key={service.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100 text-violet-700">
                          <BriefcaseBusiness className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-bold text-slate-900">
                            {service.title || "Untitled Service"}
                          </h3>

                          <p className="mt-1 text-xs text-slate-400">
                            {service.category || "Uncategorized"}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={service.status} />
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Employee
                        </p>

                        <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                          {service.user?.name || "Unknown"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Pricing
                        </p>

                        <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                          {formatPrice(service)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Location
                        </p>

                        <p className="mt-1 truncate text-xs font-semibold text-slate-700">
                          {service.district || "Not specified"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Created
                        </p>

                        <p className="mt-1 text-xs font-semibold text-slate-700">
                          {formatDate(service.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      <button
                        type="button"
                        onClick={() => setSelectedService(service)}
                        className={`${buttonBase} flex-1 border border-slate-200 bg-white px-3 py-2.5 text-slate-700 hover:bg-slate-50`}
                      >
                        <Eye className="h-4 w-4" />
                        Details
                      </button>

                      {service.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={updating || actionServiceId !== null}
                            onClick={() => void handleApprove(service)}
                            className={`${buttonBase} flex-1 bg-emerald-600 px-3 py-2.5 text-white hover:bg-emerald-700`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            Approve
                          </button>

                          <button
                            type="button"
                            disabled={updating || actionServiceId !== null}
                            onClick={() => openRejectModal(service)}
                            className={`${buttonBase} flex-1 bg-rose-600 px-3 py-2.5 text-white hover:bg-rose-700`}
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col justify-between gap-4 border-t border-slate-100 bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6">
              <p className="text-xs font-medium text-slate-500">
                Page{" "}
                <span className="font-bold text-slate-900">{currentPage}</span>{" "}
                of{" "}
                <span className="font-bold text-slate-900">{totalPages}</span>
                <span className="ml-2 text-slate-400">
                  ({totalItems} results)
                </span>
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1 || loading}
                  onClick={() =>
                    setPage((previous) => Math.max(1, previous - 1))
                  }
                  className={`${buttonBase} border border-slate-200 bg-white px-3.5 py-2.5 text-slate-600 hover:bg-slate-50`}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentPage >= totalPages || loading}
                  onClick={() =>
                    setPage((previous) => Math.min(totalPages, previous + 1))
                  }
                  className={`${buttonBase} border border-slate-200 bg-white px-3.5 py-2.5 text-slate-600 hover:bg-slate-50`}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* DETAILS MODAL */}
      {selectedService && (
        <ServiceDetailsModal
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onApprove={handleApprove}
          onReject={openRejectModal}
          busy={actionServiceId !== null}
        />
      )}

      {/* REJECTION MODAL */}
      {rejectingService && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-service-title"
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
          >
            <div className="bg-gradient-to-r from-rose-600 to-red-700 p-6 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 inline-flex rounded-xl bg-white/15 p-3">
                    <XCircle className="h-6 w-6" />
                  </div>

                  <h2
                    id="reject-service-title"
                    className="text-xl font-extrabold"
                  >
                    Reject Service
                  </h2>

                  <p className="mt-1 text-sm text-rose-100">
                    Provide a clear reason for the employee.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setRejectingService(null)}
                  disabled={actionServiceId !== null}
                  aria-label="Close rejection modal"
                  className="rounded-xl bg-white/10 p-2 text-white transition hover:bg-white/20 disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Selected Service
                </p>

                <p className="mt-2 break-words text-sm font-bold text-slate-800">
                  {rejectingService.title || "Untitled Service"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {rejectingService.category || "Uncategorized"}
                </p>
              </div>

              <form onSubmit={handleReject} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="rejection-reason"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Rejection Reason
                    <span className="ml-1 text-rose-500">*</span>
                  </label>

                  <textarea
                    id="rejection-reason"
                    value={rejectionReason}
                    onChange={(event) => {
                      setRejectionReason(event.target.value);
                      setActionError("");
                    }}
                    rows={5}
                    maxLength={1000}
                    required
                    disabled={actionServiceId !== null}
                    placeholder="Explain why this service is being rejected. Be specific and constructive..."
                    className={`${inputClass} resize-none`}
                  />

                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                      Minimum 5 characters required.
                    </p>

                    <p className="text-xs font-medium text-slate-400">
                      {rejectionReason.length}/1000
                    </p>
                  </div>
                </div>

                {actionError && (
                  <div
                    className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                    role="alert"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {actionError}
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setRejectingService(null)}
                    disabled={actionServiceId !== null}
                    className={`${buttonBase} border border-slate-200 px-5 py-3 text-slate-600 hover:bg-slate-50`}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      actionServiceId !== null ||
                      rejectionReason.trim().length < 5
                    }
                    className={`${buttonBase} bg-rose-600 px-5 py-3 text-white shadow-lg shadow-rose-200 hover:bg-rose-700`}
                  >
                    {actionServiceId === rejectingService.id ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Rejecting...
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4" />
                        Confirm Rejection
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
