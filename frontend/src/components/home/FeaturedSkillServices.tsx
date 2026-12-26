import Link from "next/link";
import { Clock3, MapPin, Sparkles, ArrowUpRight } from "lucide-react";
import SkillServiceThumbnail from "@/components/skills/SkillServiceThumbnail";
import {
  assetUrl,
  card,
  container,
  section,
  SectionHeading,
  EmptyState,
  Meta,
  Tags,
} from "./HomeUI.tsx";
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
function formatPrice(skill: SkillService): string {
  const currency = skill.currency || "BDT";
  const format = (n: number) =>
    `${currency === "BDT" ? "৳" : currency + " "}${n.toLocaleString("en-BD")}`;
  if (skill.isNegotiable || skill.pricingType === "NEGOTIABLE")
    return "Negotiable";
  if (skill.pricingType === "HOURLY" && skill.hourlyRate != null)
    return format(skill.hourlyRate) + " / hr";
  if (skill.pricingType === "FIXED" && skill.fixedPrice != null)
    return format(skill.fixedPrice);
  if (skill.fixedPrice != null) return format(skill.fixedPrice);
  if (skill.hourlyRate != null) return format(skill.hourlyRate) + " / hr";
  return "Price on request";
}
function SkillServiceCard({ skill }: { skill: SkillService }) {
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className={card + " group flex min-w-0 flex-col overflow-hidden"}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <SkillServiceThumbnail
          src={assetUrl(skill.coverImageUrl)}
          alt={skill.title}
        />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-violet-50 px-2 py-1 text-xs font-medium text-violet-700">
            {skill.category}
          </span>
          {skill.workMode && (
            <span className="text-xs font-medium capitalize text-slate-500">
              {skill.workMode.toLowerCase().replaceAll("_", " ")}
            </span>
          )}
        </div>
        <h3 className="line-clamp-2 text-lg font-bold leading-snug text-slate-950 group-hover:text-violet-700">
          {skill.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
          {skill.description}
        </p>
        <div className="mt-4">
          <Tags items={skill.skills} />
        </div>
        <div className="mt-5 flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-bold text-violet-800">
            {(skill.providerName || "P").charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-800">
              {skill.providerName}
            </p>
            {skill.headline && (
              <p className="truncate text-xs text-slate-500">
                {skill.headline}
              </p>
            )}
          </div>
          <ArrowUpRight
            size={18}
            className="shrink-0 text-slate-400 group-hover:text-violet-700"
          />
        </div>
        <div className="mt-4">
          <Meta>
            {skill.district && (
              <span className="flex items-center gap-1">
                <MapPin size={14} />
                {skill.district}
              </span>
            )}
            {skill.deliveryDays != null && (
              <span className="flex items-center gap-1">
                <Clock3 size={14} />
                {skill.deliveryDays} days
              </span>
            )}
          </Meta>
        </div>
        <div className="mt-auto">
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <span className="text-xs text-slate-500">Service price</span>
            <span className="text-right text-base font-bold text-slate-950">
              {formatPrice(skill)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
export default function FeaturedSkillServices({
  services,
}: FeaturedSkillServicesProps) {
  return (
    <section className={section + " bg-white"}>
      <div className={container}>
        <SectionHeading
          title="Professional skill services"
          description="Find the right expertise, from design to development and more."
          href="/skills"
          action="Browse all services"
        />
        {services?.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {services.slice(0, 8).map((skill) => (
              <SkillServiceCard key={skill.id} skill={skill} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No professional services yet"
            description="Approved services will appear here once available."
            href="/skills"
            action="Browse services"
          />
        )}
      </div>
    </section>
  );
}
