import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

export const container = "mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8";
export const section = "py-12 sm:py-16 lg:py-20";
export const primary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-violet-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2";
export const outline =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-violet-300 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500";
export const card =
  "rounded-2xl border border-slate-200 bg-white transition-colors hover:border-violet-300";

export function SectionHeading({
  title,
  description,
  href,
  action,
}: {
  title: string;
  description?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl lg:text-[36px]">
          {title}
        </h2>
        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {href && action && (
        <Link href={href} className={outline + " self-start sm:self-auto"}>
          {action}
          <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  );
}
export function EmptyState({
  icon: Icon,
  title,
  description,
  href,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  action: string;
}) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-6 sm:flex-row sm:items-center sm:px-7">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
        <Icon size={23} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      <Link href={href} className={outline}>
        {action}
      </Link>
    </div>
  );
}
export function Tags({
  items = [],
  limit = 3,
}: {
  items?: string[];
  limit?: number;
}) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.slice(0, limit).map((item, i) => (
        <span
          key={item + i}
          className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
        >
          {item}
        </span>
      ))}
      {items.length > limit && (
        <span className="rounded-md bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
          +{items.length - limit}
        </span>
      )}
    </div>
  );
}
export function Meta({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-600">
      {children}
    </div>
  );
}
export function assetUrl(value?: string | null): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return null;
  const path = value.startsWith("/") ? value : "/" + value;
  try {
    const base = process.env.NEXT_PUBLIC_API_URL;
    return base ? new URL(path, new URL(base).origin).toString() : path;
  } catch {
    return path;
  }
}
