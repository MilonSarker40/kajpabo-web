import Link from "next/link";
import { BriefcaseBusiness, UserRound, ArrowUpRight } from "lucide-react";
import { container, primary } from "./HomeUI.tsx";
export default function CTASection() {
  return (
    <section className="bg-white pb-12 sm:pb-16 lg:pb-20">
      <div className={container + " grid gap-4 md:grid-cols-2 lg:gap-5"}>
        <article className="rounded-2xl border border-violet-100 bg-violet-50 p-7 sm:p-9">
          <UserRound size={30} className="text-violet-700" />
          <h2 className="mt-5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Looking for work?
          </h2>
          <p className="mb-6 mt-3 max-w-md text-sm leading-7 text-slate-600 sm:text-base">
            Build your career, discover projects and turn your skills into
            opportunities.
          </p>
          <Link href="/register?role=EMPLOYEE" className={primary}>
            Join as Employee <ArrowUpRight size={17} />
          </Link>
        </article>
        <article className="rounded-2xl bg-[#252044] p-7 text-white sm:p-9">
          <BriefcaseBusiness size={30} className="text-violet-300" />
          <h2 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            Looking for talent?
          </h2>
          <p className="mb-6 mt-3 max-w-md text-sm leading-7 text-violet-100 sm:text-base">
            Find skilled professionals, post opportunities and build your next
            great team.
          </p>
          <Link
            href="/register?role=CLIENT"
            className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-violet-900 transition hover:bg-violet-100 focus-visible:ring-2 focus-visible:ring-white"
          >
            Hire employees <ArrowUpRight size={17} />
          </Link>
        </article>
      </div>
    </section>
  );
}
