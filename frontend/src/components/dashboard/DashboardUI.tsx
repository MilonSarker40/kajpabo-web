"use client";

import Link from "next/link";
import type { ElementType } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

const number = new Intl.NumberFormat("en-US");
type Tone = "blue" | "emerald" | "violet";

const tones: Record<Tone, string> = {
  blue: "from-[#142a55] to-[#2152a1]",
  emerald: "from-[#103b3d] to-[#16736b]",
  violet: "from-[#272052] to-[#514095]",
};

export function WorkspaceHero({ title, description, tone, actions, onRefresh }: {
  title: string;
  description: string;
  tone: Tone;
  actions: { label: string; href: string }[];
  onRefresh: () => void | Promise<void>;
}) {
  return (
    <section className={`relative isolate overflow-hidden rounded-2xl bg-gradient-to-br ${tones[tone]} p-6 text-white sm:p-8`}>
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 -z-10 size-80 rounded-full border-[32px] border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 right-28 -z-10 size-64 rounded-full border-[22px] border-white/5" />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
          <p className="mt-2 text-sm leading-6 text-white/80">{description}</p>
        </div>
        <button type="button" aria-label="Refresh dashboard" onClick={() => void onRefresh()} className="grid size-10 place-items-center rounded-xl border border-white/20 bg-white/10 hover:bg-white/20">
          <RefreshCw size={17} />
        </button>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        {actions.map((action, index) => (
          <Link key={action.href} href={action.href} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${index === 0 ? "bg-white text-slate-900 hover:bg-slate-100" : "border border-white/25 bg-white/10 hover:bg-white/20"}`}>
            {action.label}<ArrowUpRight size={15} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function MetricCard({ title, value, icon: Icon, hint, tone = "blue" }: {
  title: string; value: number; icon: ElementType; hint?: string; tone?: Tone;
}) {
  const iconTone = { blue: "bg-blue-50 text-blue-700", violet: "bg-violet-50 text-violet-700", emerald: "bg-emerald-50 text-emerald-700" }[tone];
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-slate-600">{title}</p>
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${iconTone}`}><Icon size={19} /></span>
      </div>
      <p className="mt-4 text-3xl font-bold tabular-nums tracking-tight text-slate-900">{number.format(value)}</p>
      {hint && <p className="mt-1.5 text-xs leading-5 text-slate-500">{hint}</p>}
    </article>
  );
}

const statusColors: Record<string, string> = {
  PUBLISHED: "bg-emerald-500", OPEN: "bg-emerald-500", APPROVED: "bg-emerald-500", ACCEPTED: "bg-emerald-500", COMPLETED: "bg-emerald-500",
  PENDING: "bg-amber-500", REVIEWING: "bg-blue-500", IN_PROGRESS: "bg-blue-500", INTERVIEW: "bg-indigo-500", SHORTLISTED: "bg-violet-500",
  REJECTED: "bg-rose-500", CANCELLED: "bg-rose-500",
};

export function StatusOverview({ title, records, statuses }: {
  title: string; records: { status: string }[]; statuses: string[];
}) {
  const keys = Array.from(new Set([...statuses, ...records.map((record) => record.status)]));
  const counts = new Map<string, number>();
  for (const record of records) counts.set(record.status, (counts.get(record.status) ?? 0) + 1);
  return (
    <article className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h3 className="font-bold text-slate-900">{title}</h3>
        <span className="text-xs font-medium tabular-nums text-slate-500">{number.format(records.length)} total</span>
      </div>
      <div className="space-y-4">
        {keys.map((status) => {
          const count = counts.get(status) ?? 0;
          const percent = records.length ? (count / records.length) * 100 : 0;
          return <div key={status}>
            <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
              <span className="capitalize text-slate-600">{status.toLowerCase().replaceAll("_", " ")}</span>
              <span className="font-semibold tabular-nums text-slate-900">{number.format(count)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label={status} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
              <div className={`h-full rounded-full ${statusColors[status] ?? "bg-slate-400"}`} style={{ width: `${percent}%` }} />
            </div>
          </div>;
        })}
      </div>
    </article>
  );
}
