import Link from "next/link";
import {
  Code2,
  Palette,
  Megaphone,
  PenTool,
  Calculator,
  Headphones,
  GraduationCap,
  BriefcaseBusiness,
  ChevronRight,
} from "lucide-react";
import {
  card,
  container,
  section,
  SectionHeading,
  EmptyState,
} from "./HomeUI.tsx";
interface Category {
  id: string;
  name: string;
  slug: string;
  jobsCount: number;
}
interface CategorySectionProps {
  categories: Category[];
}
const icons = [
  Code2,
  Palette,
  Megaphone,
  PenTool,
  Calculator,
  Headphones,
  GraduationCap,
  BriefcaseBusiness,
];
const tones = [
  "bg-violet-50 text-violet-700",
  "bg-blue-50 text-blue-700",
  "bg-rose-50 text-rose-700",
  "bg-orange-50 text-orange-700",
  "bg-emerald-50 text-emerald-700",
];
export default function CategorySection({ categories }: CategorySectionProps) {
  return (
    <section className={section + " border-y border-slate-100 bg-slate-50/70"}>
      <div className={container}>
        <SectionHeading
          title="Explore by category"
          description="Find opportunities in the fields you care about."
          href="/jobs"
          action="Browse all jobs"
        />
        {categories.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {categories.map((category, i) => {
              const Icon = icons[i % icons.length];
              return (
                <Link
                  key={category.id}
                  href={`/jobs?category=${encodeURIComponent(category.slug)}`}
                  className={card + " group flex items-center gap-3 p-4"}
                >
                  <span
                    className={
                      "flex size-11 shrink-0 items-center justify-center rounded-xl " +
                      tones[i % tones.length]
                    }
                  >
                    <Icon size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold leading-5 text-slate-900 group-hover:text-violet-700">
                      {category.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {category.jobsCount.toLocaleString("en-BD")} jobs
                    </p>
                  </div>
                  <ChevronRight
                    className="shrink-0 text-slate-400 group-hover:text-violet-700"
                    size={18}
                  />
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon={BriefcaseBusiness}
            title="Categories are coming soon"
            description="You can still explore available opportunities."
            href="/jobs"
            action="Find jobs"
          />
        )}
      </div>
    </section>
  );
}
