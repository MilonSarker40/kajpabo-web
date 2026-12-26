import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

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
  return (
    <section className="bg-surface-muted py-16">
      <div className="container-main">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="section-heading">Popular Professional Services</h2>
            <p className="section-description mt-3">
              Explore approved services offered by KajPabo professionals.
            </p>
          </div>

          <Link
            href="/skills"
            className="flex items-center gap-2 text-sm font-semibold text-indigo"
          >
            All Services
            <ArrowRight size={17} />
          </Link>
        </div>

        {skills.length === 0 ? (
          <p className="card p-8 text-center text-sm text-muted">
            No professional services available yet.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {skills.map((skill) => (
              <Link
                key={skill.id}
                href={`/skills/${skill.slug}`}
                className="rounded-xl border border-border bg-white p-5 transition hover:border-indigo hover:shadow-md"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-light text-indigo">
                  <Sparkles size={19} />
                </div>
                <p className="mt-4 text-sm font-bold text-primary">{skill.name}</p>
                <p className="mt-1 text-xs font-medium text-indigo">{skill.category}</p>
                <p className="mt-3 line-clamp-1 text-xs text-muted">{skill.headline}</p>
                <p className="mt-2 text-xs text-muted">By {skill.providerName}</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
