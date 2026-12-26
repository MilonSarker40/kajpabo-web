import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

// ==========================================
// AUTH SHELL PROPS
// ==========================================

interface AuthShellProps {
  title: string;
  subtitle: string;
  eyebrow: string;
  children: ReactNode;
  footer?: ReactNode;
}

// ==========================================
// AUTH SHELL COMPONENT
// ==========================================

export default function AuthShell({
  title,
  subtitle,
  eyebrow,
  children,
  footer,
}: AuthShellProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f5f6ff] px-4 py-10 sm:px-6">
      {/* ======================================
          BACKGROUND GRADIENT
      ====================================== */}

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.15),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(139,92,246,0.15),_transparent_45%)]" />

      {/* ======================================
          DECORATIVE GLOW
      ====================================== */}

      <div className="pointer-events-none absolute -left-40 top-20 h-[420px] w-[420px] rounded-full bg-indigo-400/15 blur-[100px]" />

      <div className="pointer-events-none absolute -right-40 bottom-10 h-[450px] w-[450px] rounded-full bg-violet-400/15 blur-[110px]" />

      {/* ======================================
          DECORATIVE SHAPES
      ====================================== */}
      <div className="pointer-events-none absolute left-[12%] top-[18%] size-3 rounded-full bg-indigo-400/40" />
      <div className="pointer-events-none absolute right-[15%] top-[25%] size-5 rounded-full border-2 border-violet-300/50" />
      <div className="pointer-events-none absolute bottom-[18%] left-[20%] size-4 rotate-45 border border-indigo-300/50" />

      {/* ======================================
          AUTH CONTAINER
      ====================================== */}

      <div className="relative z-10 w-full max-w-xl">
        {/* ====================================
            BACK TO HOME
        ==================================== */}

        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>
        </div>

        {/* ====================================
            AUTH CARD
        ==================================== */}

        <section
          aria-labelledby="auth-page-title"
          className="relative overflow-hidden rounded-[30px] border border-white/80 bg-white/85 p-6 shadow-[0_25px_80px_rgba(65,70,140,0.12)] backdrop-blur-2xl sm:p-10"
        >
          {/* Top gradient line */}
          <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-400" />
          {/* Card background decoration */}
          <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-indigo-100/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-20 size-64 rounded-full bg-violet-100/60 blur-3xl" />

          {/* ==================================
              CARD CONTENT
          ================================== */}

          <div className="relative z-10">
            {/* ================================
                HEADER
            ================================ */}

            <div className="mb-8 text-center">
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-4 py-2 text-xs font-bold tracking-wide text-indigo-700 shadow-sm">
                <Sparkles size={14} />

                {eyebrow}
              </span>

              <h1
                id="auth-page-title"
                className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
              >
                {title}
              </h1>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-slate-500">
                {subtitle}
              </p>

              <div className="mx-auto mt-6 h-1 w-12 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" />
            </div>

            {/* ================================
                AUTH FORM
            ================================ */}

            {children}

            {/* ================================
                OPTIONAL FOOTER
            ================================ */}

            {footer && (
              <div className="mt-6 border-t border-slate-100 pt-6 text-center">
                {footer}
              </div>
            )}
          </div>
        </section>

        {/* ====================================
            COPYRIGHT
        ==================================== */}

        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} KajPabo. All rights reserved.
        </p>
      </div>
    </main>
  );
}
