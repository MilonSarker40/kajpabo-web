"use client";

import Link from "next/link";
import { ArrowUpRight, Clock3, MapPin } from "lucide-react";

import skillApi from "@/modules/skills/skill.api";

import {
  formatSkillPrice,
  formatWorkLocation,
  normalizeWorkLocations,
  getSkillHref,
  SKILL_WORK_MODE_LABELS,
} from "@/modules/skills/skill.constants";

import type { SkillService } from "@/modules/skills/skill.types";

import SkillServiceThumbnail from "./SkillServiceThumbnail";
import SkillStatusBadge from "./SkillStatusBadge";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface Props {
  skill: SkillService;
}

// ==========================================
// MAIN COMPONENT
// ==========================================

export default function SkillCard({ skill }: Props) {
  // Only approved services are publicly visible.
  if (skill.status !== "APPROVED") return null;

  // ========================================
  // BASIC INFORMATION
  // ========================================

  const href = getSkillHref(skill);

  const title = skill.title.trim() || "Skill Service";

  const category = skill.category.trim() || "Other Services";

  const imageUrl = skillApi.resolveAssetUrl(skill.coverImageUrl);

  // ========================================
  // PROVIDER INFORMATION
  // ========================================

  const providerName = skill.user?.name?.trim() || "Service provider";

  const providerHeadline = skill.user?.profile?.headline?.trim();

  // ========================================
  // WORK MODE
  // ========================================

  const workMode = skill.workMode
    ? SKILL_WORK_MODE_LABELS[skill.workMode]
    : null;

  // ========================================
  // MULTIPLE WORK LOCATIONS
  // ========================================

  const workLocations = normalizeWorkLocations(
    skill.workLocations,
    skill.district,
    skill.location,
  );

  const locationLabels = workLocations.map(formatWorkLocation).filter(Boolean);

  const primaryLocation = locationLabels[0] || "";

  const hiddenLocations = Math.max(0, locationLabels.length - 1);

  const allLocations = locationLabels.join(" • ");

  // ========================================
  // PROFESSIONAL SKILLS
  // ========================================

  const skills = Array.from(
    new Set((skill.skills ?? []).map((item) => item.trim()).filter(Boolean)),
  );

  const visibleSkills = skills.slice(0, 3);

  const hiddenSkills = Math.max(0, skills.length - visibleSkills.length);

  // ========================================
  // PRICING AND DELIVERY
  // ========================================

  const price = formatSkillPrice(skill);

  const days = skill.deliveryDays;

  const showDelivery =
    typeof days === "number" && Number.isInteger(days) && days > 0;

  // ========================================
  // RENDER
  // ========================================

  return (
    <article className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:border-indigo-200 hover:shadow-lg">
      {/* ======================================
          THUMBNAIL
      ====================================== */}

      <Link
        href={href}
        aria-label={`View ${title}`}
        className="relative block aspect-[16/10] overflow-hidden bg-indigo-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600"
      >
        <SkillServiceThumbnail src={imageUrl} alt={title} />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span
            title={category}
            className="min-w-0 max-w-[65%] truncate rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm"
          >
            {category}
          </span>

          <SkillStatusBadge
            status={skill.status}
            className="shrink-0 shadow-sm"
          />
        </div>
      </Link>

      {/* ======================================
          CARD CONTENT
      ====================================== */}

      <div className="flex flex-1 flex-col p-5">
        {/* WORK MODE */}

        {workMode && (
          <span className="mb-2 w-fit rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">
            {workMode}
          </span>
        )}

        {/* SERVICE TITLE */}

        <h2 className="text-lg font-bold leading-6 text-slate-900">
          <Link
            href={href}
            className="line-clamp-2 transition-colors hover:text-indigo-600 focus-visible:text-indigo-600"
          >
            {title}
          </Link>
        </h2>

        {/* DESCRIPTION */}

        {skill.description.trim() && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-500">
            {skill.description}
          </p>
        )}

        {/* ======================================
            PROFESSIONAL SKILLS
        ====================================== */}

        {visibleSkills.length > 0 && (
          <div
            className="mt-4 flex flex-wrap gap-1.5"
            aria-label="Professional skills"
          >
            {visibleSkills.map((item) => (
              <span
                key={item}
                title={item}
                className="max-w-full truncate rounded-md border border-indigo-100 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700"
              >
                {item}
              </span>
            ))}

            {hiddenSkills > 0 && (
              <span
                title={skills.slice(3).join(", ")}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                +{hiddenSkills} more
              </span>
            )}
          </div>
        )}

        {/* ======================================
            WORK LOCATIONS AND DELIVERY
        ====================================== */}

        {(primaryLocation || showDelivery) && (
          <div className="mt-4 space-y-2.5 text-xs font-medium text-slate-500">
            {/* MULTIPLE WORK LOCATIONS */}

            {primaryLocation && (
              <div
                className="flex min-w-0 items-start gap-1.5"
                aria-label={`Work locations: ${allLocations}`}
              >
                <MapPin
                  size={15}
                  aria-hidden="true"
                  className="mt-0.5 shrink-0 text-slate-400"
                />

                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                  <span
                    title={primaryLocation}
                    className="min-w-0 max-w-full truncate"
                  >
                    {primaryLocation}
                  </span>

                  {hiddenLocations > 0 && (
                    <span
                      title={allLocations}
                      className="shrink-0 rounded-md border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-600"
                    >
                      +{hiddenLocations} more
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* DELIVERY TIME */}

            {showDelivery && (
              <div className="flex items-center gap-1.5">
                <Clock3
                  size={15}
                  aria-hidden="true"
                  className="shrink-0 text-slate-400"
                />

                <span>
                  {days} {days === 1 ? "day" : "days"} delivery
                </span>
              </div>
            )}
          </div>
        )}

        {/* ======================================
            PROVIDER AND PRICE
        ====================================== */}

        <div className="mt-auto pt-5">
          <div className="border-t border-slate-100 pt-4">
            {/* PROVIDER */}

            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700"
              >
                {providerName.charAt(0).toUpperCase()}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-semibold text-slate-800"
                  title={providerName}
                >
                  {providerName}
                </p>

                {providerHeadline && (
                  <p
                    className="mt-0.5 truncate text-xs text-slate-500"
                    title={providerHeadline}
                  >
                    {providerHeadline}
                  </p>
                )}
              </div>
            </div>

            {/* PRICE AND DETAILS BUTTON */}

            <div className="mt-4 flex min-w-0 flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">Price</p>

                <p className="mt-1 break-words text-base font-extrabold text-slate-900 sm:text-lg">
                  {price}
                </p>
              </div>

              <Link
                href={href}
                aria-label={`View details for ${title}`}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Details
                <ArrowUpRight size={15} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
