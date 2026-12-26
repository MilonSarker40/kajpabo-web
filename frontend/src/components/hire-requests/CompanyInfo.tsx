"use client";

import { useState } from "react";
import { Building2, BadgeCheck, UserRound, MapPin } from "lucide-react";
import skillApi from "@/modules/skills/skill.api";
import type { HireRequestUser } from "@/modules/hire-requests/hire-request.types";

// ==========================================
// TYPES
// ==========================================

interface Props {
  sender?: HireRequestUser | null;
}

// ==========================================
// COMPANY LOGO
// ==========================================

interface CompanyLogoProps {
  src: string;
  companyName: string;
  isCompany: boolean;
}

function CompanyLogo({ src, companyName, isCompany }: CompanyLogoProps) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(src) && !imageError;

  return (
    <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-indigo-100 bg-indigo-50 sm:size-14">
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={`${companyName} logo`}
          loading="lazy"
          decoding="async"
          onError={() => setImageError(true)}
          className="size-full object-contain p-1.5"
        />
      ) : isCompany ? (
        <Building2 size={24} aria-hidden="true" className="text-indigo-600" />
      ) : (
        <UserRound size={24} aria-hidden="true" className="text-indigo-600" />
      )}
    </div>
  );
}

// ==========================================
// COMPANY INFORMATION
// ==========================================

export default function CompanyInfo({ sender }: Props) {
  // The backend returns the latest company first.
  const company = sender?.company?.[0];
  const clientName = sender?.name?.trim() || "";
  const companyName =
    company?.name?.trim() || sender?.companyName?.trim() || "";
  const displayName = companyName || clientName || "Unknown Client";
  const isCompany = Boolean(companyName);

  // Reuse the existing backend asset URL resolver.
  const logoSrc = skillApi.resolveAssetUrl(company?.logoUrl);

  // ========================================
  // EMPTY STATE
  // ========================================

  if (!sender) {
    return (
      <div className="flex items-center gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-slate-400">
          <Building2 size={23} aria-hidden="true" />
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-700">Unknown Client</p>

          <p className="mt-1 text-xs text-slate-500">
            Company information unavailable
          </p>
        </div>
      </div>
    );
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* COMPANY LOGO */}

      <CompanyLogo
        key={logoSrc || displayName}
        src={logoSrc}
        companyName={displayName}
        isCompany={isCompany}
      />

      {/* COMPANY DETAILS */}
      <div className="min-w-0 flex-1">
        {/* COMPANY NAME */}
        <div className="flex flex-wrap items-center gap-1.5">
          <h4
            title={displayName}
            className="truncate text-sm font-bold text-slate-900"
          >
            {displayName}
          </h4>

          {company?.verified === true && (
            <span title="Verified Company">
              <BadgeCheck
                size={17}
                aria-label="Verified company"
                className="shrink-0 text-indigo-600"
              />
            </span>
          )}
        </div>

        {/* INDUSTRY */}
        <p className="mt-1 truncate text-xs font-medium text-slate-500">
          {company?.industry?.trim() ||
            (isCompany ? "Hiring Company" : "Individual Client")}
        </p>

        {/* LOCATION */}
        {company?.district && (
          <p className="mt-1.5 flex min-w-0 items-center gap-1 text-xs text-slate-500">
            <MapPin
              size={12}
              aria-hidden="true"
              className="shrink-0 text-slate-400"
            />
            <span className="truncate">{company.district}</span>
          </p>
        )}
      </div>
    </div>
  );
}
