"use client";

import { useState } from "react";
import Link from "next/link";

import {
  BriefcaseBusiness,
  FolderKanban,
  MapPin,
  Search,
  Laptop,
  Sparkles,
  GraduationCap,
  ArrowRight,
} from "lucide-react";

import HeroVisual from "./HeroVisual";
import { container } from "./HomeUI";

// ==========================================
// QUICK LINKS
// ==========================================

const popular = [
  {
    label: "Full-time",
    href: "/jobs?type=full-time",
    icon: BriefcaseBusiness,
  },
  {
    label: "Remote",
    href: "/jobs?type=remote",
    icon: Laptop,
  },
  {
    label: "Freelance",
    href: "/projects",
    icon: FolderKanban,
  },
  {
    label: "Internships",
    href: "/jobs?type=internship",
    icon: GraduationCap,
  },
];

// ==========================================
// HERO SECTION
// ==========================================

export default function HeroSection() {
  const [searchType, setSearchType] = useState<"jobs" | "projects">("jobs");

  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  return (
    <section className="relative isolate overflow-hidden bg-[#17132F]">
      {/* =====================================
          BACKGROUND DESIGN
      ===================================== */}

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,#17132f_0%,#21163e_55%,#35205c_100%)]" />

      {/* Subtle Purple Glow */}

      <div className="pointer-events-none absolute -right-32 -top-32 h-[500px] w-[500px] rounded-full bg-violet-600/20 blur-[130px]" />

      <div className="pointer-events-none absolute -bottom-48 left-1/3 h-[400px] w-[400px] rounded-full bg-indigo-600/15 blur-[120px]" />

      {/* Background Pattern */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle, #ffffff 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          maskImage: "linear-gradient(to right, transparent, black)",
        }}
      />

      {/* =====================================
          MAIN CONTAINER
      ===================================== */}

      <div
        className={`${container} relative z-10 grid items-center gap-12 py-14 sm:py-20 lg:min-h-[620px] lg:grid-cols-[1.12fr_1fr] lg:gap-14 lg:py-20`}
      >
        {/* ===================================
            LEFT CONTENT
        =================================== */}

        <div className="min-w-0">
          {/* Platform Label */}

          <div className="mb-6 inline-flex flex-wrap items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs font-semibold text-violet-200 sm:text-sm">
            <Sparkles size={16} />
            Jobs · Projects · Professional Services
          </div>

          {/* Main Heading */}

          <h1 className="max-w-[720px] text-[28px] font-extrabold leading-[1] tracking-[-0.045em] text-white sm:text-[35px] xl:text-[40px]">
            Find work.
            <br />
            Build skills.
            <br />
            <span className="text-violet-300">Shape your future.</span>
          </h1>

          {/* Hero Description */}

          <p className="mt-4 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
            Discover meaningful jobs, freelance projects and talented
            professionals across Bangladesh — all in one place.
          </p>

          {/* ===================================
              SEARCH TYPE TABS
          =================================== */}

          <div
            className="mt-8 flex flex-wrap gap-2"
            role="group"
            aria-label="Search type"
          >
            {(["jobs", "projects"] as const).map((type) => {
              const active = searchType === type;

              const Icon = type === "jobs" ? BriefcaseBusiness : FolderKanban;

              return (
                <button
                  key={type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSearchType(type)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-all duration-200 ${
                    active
                      ? "border-violet-400/30 bg-violet-500/20 text-white"
                      : "border-transparent text-slate-400 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={17} />

                  {type === "jobs" ? "Find Jobs" : "Find Projects"}
                </button>
              );
            })}
          </div>

          {/* ===================================
              SEARCH FORM
          =================================== */}

          <form
            action={searchType === "jobs" ? "/jobs" : "/projects"}
            method="GET"
            className="mt-3 grid gap-2 rounded-2xl border border-white/20 bg-white p-2 shadow-[0_15px_45px_rgba(0,0,0,0.18)] sm:grid-cols-[1fr_0.75fr_auto] sm:items-center"
          >
            {/* Keyword */}

            <label className="flex min-w-0 items-center gap-2 rounded-lg px-3 py-3.5 focus-within:bg-violet-50">
              <Search size={21} className="shrink-0 text-violet-600" />

              <input
                type="search"
                name="search"
                aria-label={
                  searchType === "jobs" ? "Search jobs" : "Search projects"
                }
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={
                  searchType === "jobs"
                    ? "Job title or skill"
                    : "Project title or skill"
                }
                className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-500"
              />
            </label>

            {/* Location */}

            <label className="flex min-w-0 items-center gap-2 border-t border-slate-200 px-3 py-3.5 focus-within:bg-violet-50 sm:border-l sm:border-t-0">
              <MapPin size={20} className="shrink-0 text-violet-600" />

              <input
                type="text"
                name="location"
                aria-label="Location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-500"
              />
            </label>

            {/* Search Button */}

            <button
              type="submit"
              className="group inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-violet-600 px-5 py-4 text-sm font-semibold text-white transition-all duration-200 hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 focus-visible:ring-offset-2"
            >
              {searchType === "jobs" ? "Search Jobs" : "Search Projects"}

              <ArrowRight
                size={17}
                className="transition-transform group-hover:translate-x-1"
              />
            </button>
          </form>

          {/* ===================================
              QUICK LINKS
          =================================== */}

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <span className="mr-1 text-xs font-medium text-slate-400">
              Explore:
            </span>

            {popular.map(({ label, href, icon: Icon }) => (
              <Link
                key={label}
                href={href}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-all duration-200 hover:border-violet-400/50 hover:bg-violet-500/20 hover:text-white"
              >
                <Icon size={14} className="text-violet-300" />

                {label}
              </Link>
            ))}
          </div>
        </div>

        {/* ===================================
            RIGHT HERO VISUAL
        =================================== */}

        <div className="relative min-w-0">
          <HeroVisual />
        </div>
      </div>

      {/* Bottom Border */}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-violet-400/30" />
    </section>
  );
}
