"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  BriefcaseBusiness,
  Laptop,
  Layers,
  ChartNoAxesCombined,
} from "lucide-react";

export default function HeroSection() {
  const [searchType, setSearchType] = useState<"jobs" | "projects">("jobs");
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  const searchUrl = searchType === "jobs" ? "/jobs" : "/projects";

  return (
    <section className="relative overflow-hidden bg-[#f5f0ff]">
      {/* =====================================
          DESKTOP HERO SECTION
      ===================================== */}
      <div className="relative hidden w-full lg:block">
        {/* Background Image */}
        <div
          className="relative aspect-[1920/819] w-full bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: "url('/images/banner-img.png')",
          }}
        >
          {/* LEFT CONTENT */}
          <div className="absolute left-[7.5%] top-[13%] z-10 w-[40%]">
            {/* Heading */}
            <h1 className="mt-5 text-3xl font-extrabold leading-[1.12] tracking-tight uppercase text-[#11143b] xl:text-4xl">
              Find Your Dream Job Build
              <span className="bg-gradient-to-r from-purple-600 to-violet-700 bg-clip-text block text-transparent">
                Your Future
              </span>
            </h1>

            {/* Description */}
            <p className="mt-2 max-w-[540px] leading-relaxed text-[#555477]">
              Discover thousands of job opportunities, connect with top
              employers, and take the next step toward a successful career.
            </p>

            {/* Search Type */}
            {/* <div className="mt-6 flex gap-2">
              <button
                type="button"
                onClick={() => setSearchType("jobs")}
                className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  searchType === "jobs"
                    ? "bg-purple-600 text-white shadow-lg shadow-purple-200"
                    : "bg-white/90 text-gray-600 hover:bg-white"
                }`}
              >
                <BriefcaseBusiness size={17} />
                Find Jobs
              </button>

              <button
                type="button"
                onClick={() => setSearchType("projects")}
                className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                  searchType === "projects"
                    ? "bg-purple-600 text-white shadow-lg shadow-purple-200"
                    : "bg-white/90 text-gray-600 hover:bg-white"
                }`}
              >
                <Layers size={17} />
                Find Projects
              </button>
            </div> */}

            {/* Search Form */}
            <form
              action={searchUrl}
              method="GET"
              className="mt-6 flex min-h-[68px] w-full items-center gap-2 rounded-full border border-white bg-white/95 p-2 shadow-xl shadow-purple-200/50"
            >
              {/* Keyword Search */}
              <div className="flex min-w-0 flex-[1.5] items-center gap-2 px-2">
                <Search className="shrink-0 text-purple-600" size={23} />

                <input
                  type="search"
                  name="search"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={
                    searchType === "jobs"
                      ? "Job title, skill or company"
                      : "Project title or skills"
                  }
                  className="w-full min-w-0 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-500"
                />
              </div>

              {/* Divider */}
              <div className="h-9 w-px bg-gray-200" />

              {/* Location Search */}
              <div className="flex min-w-0 flex-1 items-center gap-2 px-2">
                <MapPin className="shrink-0 text-purple-600" size={23} />

                <input
                  type="text"
                  name="location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Location"
                  className="w-full min-w-0 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-500"
                />
              </div>

              {/* Search Button */}
              <button
                type="submit"
                className="flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-violet-700 px-6 py-4 text-sm font-bold text-white shadow-md transition hover:scale-[1.02] hover:shadow-lg"
              >
                <Search size={19} />

                {searchType === "jobs" ? "Find Jobs" : "Find Projects"}
              </button>
            </form>

            {/* Job Categories */}
            <div className="mt-7 grid max-w-[550px] grid-cols-4 gap-4">
              {/* Full Time */}
              <Link
                href="/jobs?type=full-time"
                className="flex flex-col items-center justify-center rounded-2xl border border-white bg-white/85 px-3 py-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <BriefcaseBusiness size={32} className="text-purple-600" />

                <span className="mt-2 text-sm font-semibold text-[#17143b]">
                  Full-time
                </span>
              </Link>

              {/* Remote */}
              <Link
                href="/jobs?type=remote"
                className="flex flex-col items-center justify-center rounded-2xl border border-white bg-white/85 px-3 py-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <Laptop size={32} className="text-blue-500" />

                <span className="mt-2 text-sm font-semibold text-[#17143b]">
                  Remote
                </span>
              </Link>

              {/* Freelance */}
              <Link
                href="/projects"
                className="flex flex-col items-center justify-center rounded-2xl border border-white bg-white/85 px-3 py-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <Layers size={32} className="text-amber-500" />

                <span className="mt-2 text-sm font-semibold text-[#17143b]">
                  Freelance
                </span>
              </Link>

              {/* Internship */}
              <Link
                href="/jobs?type=internship"
                className="flex flex-col items-center justify-center rounded-2xl border border-white bg-white/85 px-3 py-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <ChartNoAxesCombined size={32} className="text-green-500" />

                <span className="mt-2 text-sm font-semibold text-[#17143b]">
                  Internship
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================
          MOBILE & TABLET HERO SECTION
      ===================================== */}
      <div className="relative px-5 py-16 sm:px-8 sm:py-20 lg:hidden">
        {/* Background Decorations */}
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-3xl text-center">
          {/* Badge */}
          <span className="inline-flex rounded-full border border-purple-200 bg-white px-4 py-2 text-xs font-semibold text-purple-700 sm:text-sm">
            Your Career. Your Opportunity.
          </span>

          {/* Heading */}
          <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-[#11143b] sm:text-5xl">
            Join us & Explore
            <span className="block italic">
              Thousands of{" "}
              <span className="bg-gradient-to-r from-purple-600 to-violet-700 bg-clip-text text-transparent">
                Jobs
              </span>
            </span>
          </h1>

          {/* Description */}
          <p className="mx-auto mt-5 max-w-lg text-base leading-7 text-gray-600 sm:text-lg">
            Find the right job and take the next step in your career.
          </p>

          {/* Search Type */}
          <div className="mt-8 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => setSearchType("jobs")}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                searchType === "jobs"
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-200"
                  : "bg-white text-gray-600"
              }`}
            >
              <BriefcaseBusiness size={17} />
              Find Jobs
            </button>

            <button
              type="button"
              onClick={() => setSearchType("projects")}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                searchType === "projects"
                  ? "bg-purple-600 text-white shadow-lg shadow-purple-200"
                  : "bg-white text-gray-600"
              }`}
            >
              <Layers size={17} />
              Find Projects
            </button>
          </div>

          {/* Search Form */}
          <form
            action={searchUrl}
            method="GET"
            className="mt-4 flex flex-col gap-3 rounded-2xl bg-white p-3 shadow-xl"
          >
            {/* Keyword */}
            <div className="flex h-12 flex-1 items-center gap-3 px-3">
              <Search size={20} className="shrink-0 text-purple-600" />

              <input
                type="search"
                name="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={
                  searchType === "jobs"
                    ? "Job title, skills or company"
                    : "Project title or skills"
                }
                className="w-full bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>

            {/* Location */}
            <div className="flex h-12 items-center gap-2 border-t border-gray-100 px-3">
              <MapPin size={19} className="shrink-0 text-purple-600" />

              <input
                type="text"
                name="location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="w-full min-w-0 bg-transparent text-sm text-gray-800 outline-none"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-violet-700 px-7 text-sm font-semibold text-white transition hover:shadow-lg hover:shadow-purple-300"
            >
              <Search size={18} />

              {searchType === "jobs" ? "Find Jobs" : "Find Projects"}
            </button>
          </form>

          {/* Job Categories */}
          <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-4">
            <Link
              href="/jobs?type=full-time"
              className="rounded-2xl bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <BriefcaseBusiness
                className="mx-auto text-purple-600"
                size={25}
              />

              <span className="mt-2 block text-xs font-semibold text-gray-800 sm:text-sm">
                Full-time
              </span>
            </Link>

            <Link
              href="/jobs?type=remote"
              className="rounded-2xl bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <Laptop className="mx-auto text-blue-500" size={25} />

              <span className="mt-2 block text-xs font-semibold text-gray-800 sm:text-sm">
                Remote
              </span>
            </Link>

            <Link
              href="/projects"
              className="rounded-2xl bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <Layers className="mx-auto text-amber-500" size={25} />

              <span className="mt-2 block text-xs font-semibold text-gray-800 sm:text-sm">
                Freelance
              </span>
            </Link>

            <Link
              href="/jobs?type=internship"
              className="rounded-2xl bg-white p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <ChartNoAxesCombined
                className="mx-auto text-green-500"
                size={25}
              />

              <span className="mt-2 block text-xs font-semibold text-gray-800 sm:text-sm">
                Internship
              </span>
            </Link>
          </div>

          {/* CTA Buttons */}
          {/* <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/jobs"
              className="rounded-xl border border-purple-200 bg-white px-6 py-3 text-sm font-semibold text-purple-700 transition hover:bg-purple-50"
            >
              Explore Jobs
            </Link>

            <Link
              href="/register"
              className="rounded-xl bg-purple-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition hover:bg-purple-700"
            >
              Join KajPabo AI
            </Link>
          </div> */}
        </div>
      </div>

      {/* =====================================
          BOTTOM DECORATIVE LINE
      ===================================== */}
      <div className="pointer-events-none absolute bottom-0 left-0 hidden h-3 w-full bg-gradient-to-r from-violet-700 via-purple-500 to-indigo-500 lg:block" />
    </section>
  );
}
