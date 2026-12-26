"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Building2, CheckCircle2, Globe } from "lucide-react";

import { useCompanyStore } from "@/modules/company/company.store";

interface CompanySelectorProps {
  value: string;
  onChange: (companyId: string) => void;
}

export default function CompanySelector({
  value,
  onChange,
}: CompanySelectorProps) {
  const { companies, loading, error, fetchCompanies } = useCompanyStore();

  useEffect(() => {
    if (companies.length === 0) {
      fetchCompanies().catch(() => undefined);
    }
  }, [companies.length, fetchCompanies]);

  const selectedCompany = companies.find((company) => company.id === value);

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-2 block text-sm font-semibold text-gray-700">
          Select Company <span className="text-red-500">*</span>
        </label>

        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={loading}
          required
          className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-gray-100"
        >
          <option value="">
            {loading ? "Loading companies..." : "Select your company"}
          </option>

          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>

        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

        {!loading && companies.length === 0 && !error && (
          <p className="mt-2 text-sm text-amber-600">
            No company found. Please create a Company Profile first.
          </p>
        )}
      </div>

      {selectedCompany && (
        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4">
          <div className="flex items-start gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-white">
              {selectedCompany.logoUrl ? (
                <Image
                  src={selectedCompany.logoUrl}
                  alt={selectedCompany.name}
                  fill
                  sizes="64px"
                  className="object-contain p-1"
                />
              ) : (
                <Building2 className="h-8 w-8 text-gray-400" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold text-gray-900">
                  {selectedCompany.name}
                </h3>

                {selectedCompany.verified && (
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                )}
              </div>

              <p className="mt-1 text-sm text-gray-600">
                {selectedCompany.industry || "Industry not specified"}
              </p>

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                {selectedCompany.size && <span>{selectedCompany.size}</span>}

                {selectedCompany.district && (
                  <span>{selectedCompany.district}</span>
                )}

                {selectedCompany.website && (
                  <a
                    href={selectedCompany.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:underline"
                  >
                    <Globe className="h-3 w-3" />
                    Website
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
