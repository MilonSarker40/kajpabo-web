import Link from "next/link";
import { CheckCircle2, FileText } from "lucide-react";
import { container, primary, section } from "./HomeUI.tsx";
/** Supply the actual CV-builder route from your project. No guessed route is used. */
export default function CVBuilderSection({ href }: { href: string }) {
  return (
    <section className={section + " bg-white"}>
      <div className={container}>
        <div className="grid items-center gap-8 rounded-3xl border border-violet-100 bg-violet-50 p-6 sm:p-10 lg:grid-cols-2 lg:gap-12">
          <div
            className="relative hidden min-h-72 items-center justify-center overflow-hidden rounded-2xl bg-violet-100 sm:flex"
            aria-hidden="true"
          >
            <div className="absolute h-56 w-44 -translate-x-8 -rotate-12 rounded-md border border-violet-200 bg-white p-4 shadow-md">
              <div className="h-6 w-20 rounded bg-violet-200" />
              <div className="mt-4 space-y-2">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="h-1.5 rounded bg-slate-200" />
                ))}
              </div>
            </div>
            <div className="relative h-60 w-44 translate-x-8 rotate-6 rounded-md border border-violet-200 bg-white p-4 shadow-lg">
              <div className="flex items-center gap-2">
                <div className="size-8 rounded-full bg-violet-200" />
                <div>
                  <div className="h-2 w-16 rounded bg-slate-700" />
                  <div className="mt-1 h-1.5 w-12 rounded bg-slate-300" />
                </div>
              </div>
              {["PROFILE", "EXPERIENCE", "SKILLS"].map((label) => (
                <div key={label} className="mt-4">
                  <p className="text-[9px] font-bold text-violet-700">
                    {label}
                  </p>
                  <div className="mt-1 space-y-1">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="h-1 rounded bg-slate-200" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-700">
              <FileText size={18} /> Professional CV Builder
            </div>
            <h2 className="mt-4 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Make a great first impression.
            </h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Create a polished CV, choose a template and prepare for your next
              application.
            </p>
            <ul className="my-5 space-y-3 text-sm font-medium text-slate-700">
              {[
                "Professional templates",
                "Customizable CV layout",
                "PDF export",
              ].map((text) => (
                <li key={text} className="flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-600" />
                  {text}
                </li>
              ))}
            </ul>
            <Link href={href} className={primary}>
              Create your CV
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
