"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  Building2,
  Globe,
  MapPin,
  BriefcaseBusiness,
  Users,
  Plus,
  Pencil,
  ExternalLink,
  ShieldCheck,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  CalendarDays,
  CheckCircle2,
  Trash2,
} from "lucide-react";

import { companyApi } from "@/modules/company/company.api";
import type { Company } from "@/modules/company/company.types";

// ==========================================
// API CONFIGURATION
// ==========================================

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const API_ORIGIN = new URL(API_BASE_URL).origin;

// ==========================================
// ASSET URL HELPER
// ==========================================

function getLogoUrl(url?: string | null): string {
  if (!url) return "";

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  return new URL(url.startsWith("/") ? url : `/${url}`, API_ORIGIN).toString();
}

// ==========================================
// DATE FORMATTER
// ==========================================

function formatDate(date?: string | Date | null): string {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ==========================================
// COMPONENT
// ==========================================

export default function CompanyProfileListPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [logoErrors, setLogoErrors] = useState<string[]>([]);

  // ========================================
  // FETCH ALL COMPANIES
  // ========================================

  const fetchCompanies = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await companyApi.getCompanies();

      setCompanies(Array.isArray(data) ? data : []);
      setLogoErrors([]);
    } catch (err: unknown) {
      console.error("Company list fetch failed:", err);

      const message =
        err instanceof Error ? err.message : "Failed to load company profiles.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchCompanies();
  }, [fetchCompanies]);

  // ========================================
  // DELETE COMPANY
  // ========================================

  const handleDelete = async (company: Company) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${company.name}"?`,
    );

    if (!confirmed) return;

    setDeletingId(company.id);
    setError("");

    try {
      await companyApi.deleteCompany(company.id);

      setCompanies((previous) =>
        previous.filter((item) => item.id !== company.id),
      );
    } catch (err: unknown) {
      console.error("Company delete failed:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Failed to delete company profile.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ========================================
  // LOGO ERROR HANDLER
  // ========================================

  const handleLogoError = (companyId: string) => {
    setLogoErrors((previous) =>
      previous.includes(companyId) ? previous : [...previous, companyId],
    );
  };

  // ========================================
  // STATISTICS
  // ========================================

  const totalCompanies = companies.length;

  const verifiedCompanies = useMemo(
    () => companies.filter((company) => company.verified).length,
    [companies],
  );

  const pendingCompanies = totalCompanies - verifiedCompanies;

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading && companies.length === 0) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center">
        <Loader2 size={34} className="animate-spin text-indigo-600" />

        <p className="mt-4 text-sm font-medium text-slate-500">
          Loading company profiles...
        </p>
      </div>
    );
  }

  // ========================================
  // PAGE
  // ========================================

  return (
    <div className="mx-auto space-y-6 pb-10">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link
              href="/dashboard"
              className="transition hover:text-indigo-600"
            >
              Dashboard
            </Link>

            <span>/</span>

            <span>Company Profile</span>

            <span>/</span>

            <span className="font-medium text-slate-800">Profile List</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Company Profile List
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and manage all your company profiles.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchCompanies}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          <Link
            href="/dashboard/client/company-profile/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Company
          </Link>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
          <p className="text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={fetchCompanies}
            className="text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Companies"
          value={String(totalCompanies)}
          icon={<Building2 size={23} />}
          iconClass="bg-indigo-50 text-indigo-600"
          description="Your registered companies"
        />

        <StatCard
          label="Verified Companies"
          value={String(verifiedCompanies)}
          icon={<ShieldCheck size={23} />}
          iconClass="bg-emerald-50 text-emerald-600"
          description="Verification completed"
        />

        <StatCard
          label="Pending Verification"
          value={String(pendingCompanies)}
          icon={<Users size={23} />}
          iconClass="bg-amber-50 text-amber-600"
          description="Waiting for verification"
        />
      </div>

      {/* EMPTY STATE */}

      {!loading && companies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-indigo-50 text-indigo-600">
            <Building2 size={36} />
          </div>

          <h2 className="mt-6 text-xl font-bold text-slate-900">
            No Company Profile Found
          </h2>

          <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">
            You have not created any company profile yet. Create your first
            company profile to get started.
          </p>

          <Link
            href="/dashboard/client/company-profile/create"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Company Profile
          </Link>
        </div>
      ) : (
        /* COMPANY LIST */

        <div className="space-y-5">
          {companies.map((company) => {
            const logoSrc = getLogoUrl(company.logoUrl);
            const hasLogoError = logoErrors.includes(company.id);

            return (
              <div
                key={company.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* TOP GRADIENT */}

                <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-violet-500 to-blue-500" />

                <div className="p-5 sm:p-7">
                  {/* COMPANY HEADER */}

                  <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-4">
                      {/* COMPANY LOGO */}

                      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 sm:size-24">
                        {logoSrc && !hasLogoError ? (
                          <img
                            src={logoSrc}
                            alt={`${company.name} logo`}
                            className="size-full object-contain p-1"
                            onError={() => handleLogoError(company.id)}
                          />
                        ) : (
                          <ImageIcon size={32} className="text-slate-400" />
                        )}
                      </div>

                      {/* COMPANY NAME */}

                      <div className="min-w-0 pt-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="break-words text-xl font-bold text-slate-900 sm:text-2xl">
                            {company.name}
                          </h2>

                          {company.verified && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              <ShieldCheck size={13} />
                              Verified
                            </span>
                          )}
                        </div>

                        <p className="mt-1 text-sm text-slate-500">
                          {company.industry || "Industry not specified"}
                        </p>

                        {company.website && (
                          <a
                            href={company.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-sm font-medium text-indigo-600 hover:text-indigo-700"
                          >
                            <Globe size={15} className="shrink-0" />
                            {company.website}
                            <ExternalLink size={13} className="shrink-0" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <Link
                        href={`/dashboard/client/company-profile/${company.id}/edit`}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600"
                      >
                        <Pencil size={16} />
                        Edit
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleDelete(company)}
                        disabled={deletingId === company.id}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {deletingId === company.id ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Trash2 size={16} />
                        )}
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* DIVIDER */}

                  <div className="my-7 border-t border-slate-100" />

                  {/* COMPANY DETAILS */}

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    <InfoItem
                      icon={<BriefcaseBusiness size={18} />}
                      label="Industry"
                      value={company.industry}
                    />

                    <InfoItem
                      icon={<Users size={18} />}
                      label="Company Size"
                      value={company.size}
                    />

                    <InfoItem
                      icon={<MapPin size={18} />}
                      label="District"
                      value={company.district}
                    />

                    <InfoItem
                      icon={<Building2 size={18} />}
                      label="Office Address"
                      value={company.address}
                    />

                    <InfoItem
                      icon={<Globe size={18} />}
                      label="Website"
                      value={company.website}
                    />

                    <InfoItem
                      icon={<ShieldCheck size={18} />}
                      label="Verification"
                      value={
                        company.verified ? "Verified" : "Pending Verification"
                      }
                    />
                  </div>

                  {/* COMPANY DESCRIPTION */}

                  {company.description && (
                    <>
                      <div className="my-7 border-t border-slate-100" />

                      <div>
                        <h3 className="font-bold text-slate-900">
                          About Company
                        </h3>

                        <p className="mt-3 whitespace-pre-line text-sm leading-7 text-slate-600">
                          {company.description}
                        </p>
                      </div>
                    </>
                  )}

                  {/* FOOTER INFORMATION */}

                  <div className="mt-7 flex flex-col justify-between gap-3 rounded-xl bg-slate-50 px-4 py-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <CalendarDays size={15} />
                      <span>
                        Profile created: {formatDate(company.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <CheckCircle2 size={15} />
                      <span className="break-all">
                        Profile ID: {company.id}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ==========================================
// STAT CARD COMPONENT
// ==========================================

function StatCard({
  label,
  value,
  icon,
  iconClass,
  description,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconClass: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>

          <h2 className="mt-2 text-3xl font-bold text-slate-900">{value}</h2>

          <p className="mt-2 text-xs text-slate-400">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>{icon}</div>
      </div>
    </div>
  );
}

// ==========================================
// INFO ITEM COMPONENT
// ==========================================

function InfoItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="shrink-0 rounded-lg bg-indigo-50 p-2 text-indigo-600">
        {icon}
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-800">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}
