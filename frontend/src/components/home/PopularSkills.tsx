import Link from "next/link";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { container, section, SectionHeading, card } from "./HomeUI";
interface SkillService {
  id: string;
  name: string;
  slug: string;
  category: string;
  providerName: string;
  headline: string;
}
interface PopularSkillsProps {
  skills: SkillService[];
}
export default function PopularSkills({ skills }: PopularSkillsProps) {
  if (!skills.length) return null;
  return (
    <section className={section + " bg-slate-50/70"}>
      <div className={container}>
        <SectionHeading
          title="Explore more services"
          href="/skills"
          action="All services"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {skills.map((skill) => (
            <Link
              key={skill.id}
              href={`/skills/${skill.slug}`}
              className={card + " group flex flex-col p-4"}
            >
              <div className="flex items-center justify-between">
                <Sparkles size={22} className="text-violet-700" />
                <ArrowUpRight
                  size={17}
                  className="text-slate-400 group-hover:text-violet-700"
                />
              </div>
              <h3 className="mt-3 font-semibold text-slate-900">
                {skill.name}
              </h3>
              <p className="mt-1 text-xs text-violet-700">{skill.category}</p>
              <p className="mt-3 line-clamp-1 text-sm text-slate-600">
                {skill.headline}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                By {skill.providerName}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
