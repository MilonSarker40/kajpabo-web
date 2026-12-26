"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  Plus,
  Pencil,
  Trash2,
  Globe,
  MapPin,
  Users,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";

import { useCompanyStore } from "@/modules/company/company.store";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

const API_ORIGIN = new URL(API_BASE_URL).origin;

function getLogoUrl(url?: string | null) {
  if (!url) return "";

  if (/^https?:\/\//i.test(url)) return url;

  return new URL(url.startsWith("/") ? url : `/${url}`, API_ORIGIN).toString();
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function CompanyProfileListPage() {
  const {
    companies,
    loading,
    deleting,
    error,
    fetchCompanies,
    deleteCompany,
    clearError,
  } = useCompanyStore();

  useEffect(() => {
    void fetchCompanies();
  }, [fetchCompanies]);

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      const confirmed = window.confirm(
        `Are you sure you want to delete "${name}"? This action cannot be undone.`,
      );

      if (!confirmed) return;

      clearError();

      try {
        await deleteCompany(id);
      } catch {
        // Store maintains the API error.
      }
    },
    [deleteCompany, clearError],
  );

  if (loading && companies.length === 0) {
    return (
      <div className="flex min-h-[350px] items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Company Profiles
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage all companies connected to your account.
          </p>
        </div>

        <Link
          href="/dashboard/company-profile/create"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <Plus size={18} />
          Add Company
        </Link>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            onClick={() => void fetchCompanies()}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Companies
            </span>
            <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
              <Building2 size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {companies.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Verified Companies
            </span>
            <span className="rounded-xl bg-green-50 p-2.5 text-green-600">
              <ShieldCheck size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {companies.filter((item) => item.verified).length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Pending Verification
            </span>
            <span className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
              <ShieldCheck size={20} />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {companies.filter((item) => !item.verified).length}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-slate-900">All Companies</h2>

        <button
          onClick={() => void fetchCompanies()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {companies.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Building2 size={30} />
          </div>

          <h3 className="mt-4 text-lg font-bold text-slate-900">
            No company profiles yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
            Create your first company profile to start managing your business
            information.
          </p>

          <Link
            href="/dashboard/company-profile/create"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Create First Company
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {companies.map((company) => (
            <article
              key={company.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start gap-4 p-5">
                <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                  {company.logoUrl ? (
                    <img
                      src={getLogoUrl(company.logoUrl)}
                      alt={`${company.name} logo`}
                      className="size-full object-contain p-1"
                    />
                  ) : (
                    <Building2 size={28} className="text-slate-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-words font-bold text-slate-900">
                      {company.name}
                    </h3>

                    {company.verified && (
                      <ShieldCheck
                        size={16}
                        className="shrink-0 text-blue-600"
                      />
                    )}
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {company.industry || "Industry not specified"}
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                      company.verified
                        ? "bg-green-50 text-green-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {company.verified ? "Verified" : "Pending"}
                  </span>
                </div>
              </div>

              {company.description && (
                <p className="px-5 text-sm leading-6 text-slate-600">
                  {company.description.length > 130
                    ? `${company.description.slice(0, 130)}...`
                    : company.description}
                </p>
              )}

              <div className="space-y-3 px-5 py-4 text-sm text-slate-500">
                {company.website && (
                  <div className="flex items-center gap-2">
                    <Globe size={15} className="shrink-0" />
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="truncate text-blue-600 hover:underline"
                    >
                      {company.website}
                    </a>
                  </div>
                )}

                {company.district && (
                  <div className="flex items-center gap-2">
                    <MapPin size={15} className="shrink-0" />
                    <span>{company.district}</span>
                  </div>
                )}

                {company.size && (
                  <div className="flex items-center gap-2">
                    <Users size={15} className="shrink-0" />
                    <span>{company.size}</span>
                  </div>
                )}

                <p className="border-t border-slate-100 pt-3 text-xs">
                  Created: {formatDate(company.createdAt)}
                </p>
              </div>

              <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 p-4">
                <Link
                  href={`/dashboard/company-profile/${company.id}/edit`}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Pencil size={15} />
                  Edit
                </Link>

                <button
                  type="button"
                  onClick={() => void handleDelete(company.id, company.name)}
                  disabled={deleting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-white px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={15} />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
