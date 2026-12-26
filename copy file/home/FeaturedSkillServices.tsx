import Link from "next/link";
import { ArrowRight, Clock3, MapPin, Sparkles, Wallet } from "lucide-react";

import SkillServiceThumbnail from "@/components/skills/SkillServiceThumbnail";

// ==========================================
// TYPES
// ==========================================

interface SkillService {
  id: string;
  title: string;
  slug: string;
  category: string;
  description: string;
  skills: string[];
  providerName: string;
  headline?: string | null;
  district?: string | null;
  workMode?: string | null;
  pricingType?: string | null;
  hourlyRate?: number | null;
  fixedPrice?: number | null;
  currency?: string;
  isNegotiable?: boolean;
  deliveryDays?: number | null;
  coverImageUrl?: string | null;
}

interface FeaturedSkillServicesProps {
  services: SkillService[];
}

// ==========================================
// IMAGE URL HELPER
// ==========================================

function getImageUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;

  // Already an absolute URL
  if (/^https?:\/\//i.test(imageUrl)) {
    return imageUrl;
  }

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!apiUrl) {
    return imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;
  }

  // Remove /api/v1 from API URL
  const origin = apiUrl.replace(/\/api\/v\d+\/?$/i, "").replace(/\/$/, "");

  const normalizedPath = imageUrl.startsWith("/") ? imageUrl : `/${imageUrl}`;

  return `${origin}${normalizedPath}`;
}

// ==========================================
// PRICE FORMATTER
// ==========================================

function formatPrice(skill: SkillService): string {
  const currency = skill.currency || "BDT";

  if (skill.isNegotiable) {
    return "Negotiable";
  }

  if (skill.pricingType === "HOURLY" && skill.hourlyRate != null) {
    return `${currency} ${skill.hourlyRate.toLocaleString()} / hr`;
  }

  if (skill.pricingType === "FIXED" && skill.fixedPrice != null) {
    return `${currency} ${skill.fixedPrice.toLocaleString()}`;
  }

  if (skill.hourlyRate != null) {
    return `${currency} ${skill.hourlyRate.toLocaleString()} / hr`;
  }

  if (skill.fixedPrice != null) {
    return `${currency} ${skill.fixedPrice.toLocaleString()}`;
  }

  return "Price on request";
}

// ==========================================
// SKILL SERVICE CARD
// ==========================================

function SkillServiceCard({ skill }: { skill: SkillService }) {
  const imageUrl = getImageUrl(skill.coverImageUrl);

  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl"
    >
      {/* Thumbnail */}
      <div className="relative h-52 overflow-hidden bg-slate-100">
        <SkillServiceThumbnail src={imageUrl} alt={skill.title} />

        {/* Category */}
        <div className="absolute left-4 top-4">
          <span className="rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur">
            {skill.category}
          </span>
        </div>

        {/* Work Mode */}
        {skill.workMode && (
          <div className="absolute right-4 top-4">
            <span className="rounded-full bg-slate-900/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur">
              {skill.workMode}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        {/* Label */}
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-indigo-600">
          <Sparkles className="size-3.5" />
          <span>Professional Service</span>
        </div>

        {/* Title */}
        <h3 className="mb-2 line-clamp-2 text-lg font-bold leading-snug text-slate-900 transition-colors group-hover:text-indigo-700">
          {skill.title}
        </h3>

        {/* Description */}
        <p className="mb-4 line-clamp-2 text-sm leading-6 text-slate-500">
          {skill.description}
        </p>

        {/* Skills */}
        {skill.skills?.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {skill.skills.slice(0, 3).map((item, index) => (
              <span
                key={`${item}-${index}`}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
              >
                {item}
              </span>
            ))}

            {skill.skills.length > 3 && (
              <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-600">
                +{skill.skills.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto border-t border-slate-100 pt-4">
          {/* Provider */}
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">
                {skill.providerName}
              </p>

              <p className="truncate text-xs text-slate-500">
                {skill.headline || "Verified Professional"}
              </p>
            </div>

            {skill.district && (
              <div className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                <MapPin className="size-3.5" />
                <span>{skill.district}</span>
              </div>
            )}
          </div>

          {/* Price and Delivery */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-slate-900">
              <Wallet className="size-4 shrink-0 text-indigo-600" />

              <span className="truncate">{formatPrice(skill)}</span>
            </div>

            {skill.deliveryDays != null && (
              <div className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                <Clock3 className="size-3.5" />
                <span>{skill.deliveryDays} days</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}

// ==========================================
// FEATURED SKILL SERVICES
// ==========================================

export default function FeaturedSkillServices({
  services,
}: FeaturedSkillServicesProps) {
  if (!services || services.length === 0) {
    return null;
  }

  return (
    <section className="bg-slate-50 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="size-3.5" />
              EXPLORE SERVICES
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              Featured Skill Services
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
              Discover skilled professionals and find the right service for your
              next project.
            </p>
          </div>

          <Link
            href="/skills"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-indigo-200 bg-white px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:border-indigo-600 hover:bg-indigo-600 hover:text-white"
          >
            Explore All Services
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Service Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
          {services.slice(0, 8).map((skill) => (
            <SkillServiceCard key={skill.id} skill={skill} />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-10 text-center">
          <Link
            href="/skills"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            Browse All Skill Services
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
