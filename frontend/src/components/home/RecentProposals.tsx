import Link from "next/link";
import { UserRound, CalendarDays } from "lucide-react";
import { container, section, SectionHeading, card, outline } from "./HomeUI";
interface Proposal {
  id: string;
  projectTitle: string;
  projectSlug: string;
  employeeName: string;
  bidAmount: string;
  deliveryTime: string;
}
export default function RecentProposals({
  proposals,
}: {
  proposals: Proposal[];
}) {
  if (!proposals.length) return null;
  return (
    <section className={section + " bg-white"}>
      <div className={container}>
        <SectionHeading
          title="Recent marketplace activity"
          description="Discover projects receiving proposals."
          href="/projects"
          action="Browse projects"
        />
        <div className="grid gap-3">
          {proposals.map((p) => (
            <article
              key={p.id}
              className={
                card +
                " flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
              }
            >
              <div className="min-w-0">
                <Link
                  href={`/projects/${p.projectSlug}`}
                  className="font-bold text-slate-950 hover:text-violet-700"
                >
                  {p.projectTitle}
                </Link>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                  <UserRound size={15} />
                  {p.employeeName}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <div>
                  <p className="text-xs text-slate-500">Bid amount</p>
                  <p className="font-bold text-emerald-700">{p.bidAmount}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Delivery</p>
                  <p className="flex items-center gap-1.5 text-sm text-slate-700">
                    <CalendarDays size={15} />
                    {p.deliveryTime}
                  </p>
                </div>
                <Link href={`/projects/${p.projectSlug}`} className={outline}>
                  View project
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
