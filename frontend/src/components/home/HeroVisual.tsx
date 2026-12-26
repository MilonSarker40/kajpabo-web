import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  FolderKanban,
} from "lucide-react";

export default function HeroVisual() {
  return (
    <div className="relative hidden min-w-0 lg:block">
      <div className="relative min-h-[430px] overflow-hidden rounded-3xl bg-violet-100">
        <Image
          src="/images/kajpabo-career-hero.png"
          alt="Professional working on a laptop in a bright workplace"
          fill
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover object-center"
        />
      </div>
      <Link
        href="/jobs"
        className="absolute -left-5 top-7 flex items-center gap-3 rounded-xl border border-white bg-white p-3.5 shadow-lg shadow-slate-900/10 transition hover:border-violet-300"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-violet-50 text-violet-700">
          <BriefcaseBusiness size={21} />
        </span>
        <div>
          <span className="block text-sm font-bold text-slate-900">
            Discover opportunities
          </span>
          <span className="text-xs text-slate-500">
            Find work that fits you
          </span>
        </div>
        <ArrowUpRight size={16} className="text-violet-700" />
      </Link>
      <Link
        href="/projects"
        className="absolute -bottom-4 right-4 flex items-center gap-3 rounded-xl border border-white bg-white p-3.5 shadow-lg shadow-slate-900/10 transition hover:border-violet-300"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
          <FolderKanban size={20} />
        </span>
        <div>
          <span className="block text-sm font-bold text-slate-900">
            Find freelance projects
          </span>
          <span className="text-xs text-slate-500">
            Put your skills to work
          </span>
        </div>
        <CheckCircle2 size={19} className="text-emerald-600" />
      </Link>
    </div>
  );
}
