import Image from "next/image";
import { MapPin, Star } from "lucide-react";
import {
  assetUrl,
  container,
  section,
  SectionHeading,
  card,
  Tags,
} from "./HomeUI";
interface Employee {
  id: string;
  slug: string;
  name: string;
  title: string;
  location: string;
  rating: number;
  skills: string[];
  avatarUrl?: string | null;
}
export default function TopEmployees({ employees }: { employees: Employee[] }) {
  if (!employees.length) return null;
  return (
    <section className={section + " bg-slate-50/70"}>
      <div className={container}>
        <SectionHeading
          title="Top professionals"
          description="Meet skilled professionals ready to work with you."
          href="/employees"
          action="Find talent"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {employees.map((e) => (
            <article key={e.id} className={card + " p-5"}>
              <div className="flex items-center gap-3">
                <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-violet-100 text-lg font-bold text-violet-700">
                  {assetUrl(e.avatarUrl) ? (
                    <Image
                      src={assetUrl(e.avatarUrl)!}
                      alt={e.name}
                      fill
                      sizes="56px"
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    e.name.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-slate-950">{e.name}</h3>
                  <p className="text-sm text-slate-600">{e.title}</p>
                </div>
              </div>
              <div className="my-4 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <MapPin size={14} />
                  {e.location}
                </span>
                {Number.isFinite(e.rating) && e.rating > 0 && (
                  <span className="flex items-center gap-1 font-semibold">
                    <Star size={14} className="fill-amber-400 text-amber-500" />
                    {e.rating.toFixed(1)}
                  </span>
                )}
              </div>
              <Tags items={e.skills} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
