"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Sparkles,
  ArrowRight,
  BriefcaseBusiness,
  Users,
  TrendingUp,
  CheckCircle2,
  Code2,
  Palette,
  Megaphone,
  Database,
} from "lucide-react";

const popularJobs = [
  "Frontend Developer",
  "UI/UX Designer",
  "Digital Marketing",
];

const jobCategories = [
  { name: "Development", icon: Code2, jobs: "120+ Jobs" },
  { name: "Design", icon: Palette, jobs: "85+ Jobs" },
  { name: "Marketing", icon: Megaphone, jobs: "60+ Jobs" },
  { name: "Data Entry", icon: Database, jobs: "45+ Jobs" },
];

export default function HeroSection() {
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const params = new URLSearchParams();

    if (keyword.trim()) params.set("keyword", keyword.trim());
    if (location.trim()) params.set("location", location.trim());

    window.location.href = `/jobs?${params.toString()}`;
  };

  return (
    <section className="relative isolate overflow-hidden bg-[#0B1025]">
      {/* Background effects */}
      <div className="pointer-events-none absolute -left-40 top-0 size-[450px] rounded-full bg-indigo-600/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 size-[500px] rounded-full bg-blue-500/20 blur-[130px]" />

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.2) 1px, transparent 1px)",
          backgroundSize: "50px 50px",
        }}
      />

      <div className="container-main relative grid items-center gap-14 py-20 sm:py-24 lg:min-h-[680px] lg:grid-cols-2 lg:gap-10 lg:py-28">
        {/* LEFT CONTENT */}
        <div className="relative z-10">
          {/* Badge */}
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-4 py-2 text-sm font-medium text-indigo-200">
            <Sparkles size={16} className="text-yellow-300" />
            Your Career Starts Here
          </div>

          {/* Heading */}
          <h1 className="max-w-2xl text-4xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-[62px]">
            চাকরি খুঁজুন,
            <span className="mt-2 block bg-gradient-to-r from-indigo-300 via-purple-300 to-blue-300 bg-clip-text text-transparent">
              নিজের ভবিষ্যৎ গড়ুন।
            </span>
          </h1>

          {/* Description */}
          <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
            আপনার যোগ্যতা ও দক্ষতা অনুযায়ী খুঁজে নিন পছন্দের চাকরি। তৈরি করুন
            নিজের প্রোফাইল, আবেদন করুন এবং শুরু করুন আপনার সফল ক্যারিয়ার —
            KajPabo AI-এর সাথে।
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleSearch}
            className="mt-9 rounded-2xl border border-white/10 bg-white p-2 shadow-[0_25px_80px_rgba(0,0,0,0.3)] sm:flex sm:items-center"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3">
              <Search size={21} className="shrink-0 text-indigo-600" />

              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Job title, skills or keywords"
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>

            <div className="mx-3 hidden h-9 w-px bg-slate-200 sm:block" />

            <div className="flex min-w-0 flex-1 items-center gap-3 px-3 py-3">
              <MapPin size={21} className="shrink-0 text-indigo-600" />

              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="w-full min-w-0 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 sm:w-auto"
            >
              <Search size={18} />
              Find Jobs
            </button>
          </form>

          {/* Popular Searches */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
            <span className="mr-1 text-slate-400">Popular:</span>

            {popularJobs.map((job) => (
              <Link
                key={job}
                href={`/jobs?keyword=${encodeURIComponent(job)}`}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 transition hover:border-indigo-400/50 hover:bg-indigo-500/10 hover:text-white"
              >
                {job}
              </Link>
            ))}
          </div>

          {/* CTA */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 text-sm font-semibold text-white transition hover:text-indigo-300"
            >
              Explore all jobs
              <ArrowRight size={17} />
            </Link>

            <span className="h-4 w-px bg-white/20" />

            <Link
              href="/register"
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-300 transition hover:text-white"
            >
              Create your profile
              <ArrowRight size={17} />
            </Link>
          </div>

          {/* Statistics */}
          <div className="mt-12 grid max-w-lg grid-cols-3 gap-5 border-t border-white/10 pt-7">
            <div>
              <h3 className="text-2xl font-extrabold text-white">500+</h3>
              <p className="mt-1 text-xs text-slate-400">Active Jobs</p>
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-white">1K+</h3>
              <p className="mt-1 text-xs text-slate-400">Job Seekers</p>
            </div>

            <div>
              <h3 className="text-2xl font-extrabold text-white">200+</h3>
              <p className="mt-1 text-xs text-slate-400">Companies</p>
            </div>
          </div>
        </div>

        {/* RIGHT VISUAL */}
        <div className="relative mx-auto hidden w-full max-w-[510px] lg:block">
          {/* Decorative circles */}
          <div className="absolute left-1/2 top-1/2 size-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-300/10" />
          <div className="absolute left-1/2 top-1/2 size-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-indigo-300/10" />

          {/* Main Card */}
          <div className="relative z-10 rounded-[30px] border border-white/15 bg-white/[0.08] p-6 shadow-2xl shadow-black/20 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-300">Your Career Dashboard</p>
                <h3 className="mt-1 text-2xl font-bold text-white">
                  Find Your Opportunity
                </h3>
              </div>

              <div className="flex size-12 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
                <BriefcaseBusiness size={24} />
              </div>
            </div>

            {/* Profile Card */}
            <div className="mt-7 rounded-2xl border border-white/10 bg-white/10 p-5">
              <div className="flex items-center gap-4">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-400 to-blue-500 text-white">
                  <Users size={27} />
                </div>

                <div className="flex-1">
                  <p className="font-bold text-white">Build Your Career</p>
                  <p className="mt-1 text-xs text-slate-300">
                    Showcase your skills and experience
                  </p>
                </div>

                <CheckCircle2 size={21} className="text-green-400" />
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-[75%] rounded-full bg-gradient-to-r from-indigo-400 to-blue-400" />
              </div>

              <div className="mt-2 flex justify-between text-xs text-slate-400">
                <span>Profile strength</span>
                <span className="font-semibold text-indigo-200">75%</span>
              </div>
            </div>

            {/* Opportunity List */}
            <div className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <h4 className="font-semibold text-white">
                  Explore Opportunities
                </h4>

                <span className="text-xs text-indigo-300">Discover more</span>
              </div>

              <div className="space-y-3">
                {[
                  {
                    title: "Frontend Developer",
                    company: "Technology Company",
                    tag: "Full Time",
                    icon: Code2,
                  },
                  {
                    title: "UI/UX Designer",
                    company: "Creative Studio",
                    tag: "Remote",
                    icon: Palette,
                  },
                  {
                    title: "Digital Marketer",
                    company: "Marketing Agency",
                    tag: "Part Time",
                    icon: Megaphone,
                  },
                ].map((job) => {
                  const Icon = job.icon;

                  return (
                    <div
                      key={job.title}
                      className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 transition hover:bg-white/10"
                    >
                      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-200">
                        <Icon size={20} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {job.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {job.company}
                        </p>
                      </div>

                      <span className="rounded-full bg-green-400/10 px-2.5 py-1 text-[10px] font-semibold text-green-300">
                        {job.tag}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-5">
              <div className="flex size-10 items-center justify-center rounded-full bg-green-400/15 text-green-300">
                <TrendingUp size={20} />
              </div>

              <div>
                <p className="text-sm font-semibold text-white">
                  Your next opportunity is waiting!
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Take the first step towards your future.
                </p>
              </div>
            </div>
          </div>

          {/* Floating Badge */}
          <div className="absolute -right-8 top-20 z-20 hidden items-center gap-3 rounded-2xl border border-white/15 bg-[#1C2344] p-4 shadow-xl xl:flex">
            <div className="flex size-10 items-center justify-center rounded-xl bg-green-400/15 text-green-300">
              <CheckCircle2 size={21} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">New Opportunities</p>
              <p className="text-xs text-slate-400">Start applying today</p>
            </div>
          </div>

          {/* Floating Bottom Badge */}
          <div className="absolute -bottom-6 -left-8 z-20 hidden items-center gap-3 rounded-2xl border border-white/15 bg-[#1C2344] p-4 shadow-xl xl:flex">
            <div className="flex size-10 items-center justify-center rounded-xl bg-blue-400/15 text-blue-300">
              <BriefcaseBusiness size={21} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Career Growth</p>
              <p className="text-xs text-slate-400">One step at a time</p>
            </div>
          </div>
        </div>
      </div>

      {/* Job Categories */}
      <div className="container-main relative pb-12">
        <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur-xl sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
                Explore Careers
              </p>
              <h3 className="mt-1 text-lg font-bold text-white">
                Popular Job Categories
              </h3>
            </div>

            <Link
              href="/jobs"
              className="flex items-center gap-1 text-sm font-semibold text-indigo-300 hover:text-white"
            >
              View All
              <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {jobCategories.map((category) => {
              const Icon = category.icon;

              return (
                <Link
                  key={category.name}
                  href={`/jobs?category=${encodeURIComponent(category.name)}`}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 transition hover:-translate-y-1 hover:border-indigo-400/40 hover:bg-indigo-500/10"
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 transition group-hover:bg-indigo-500 group-hover:text-white">
                    <Icon size={20} />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">
                      {category.name}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {category.jobs}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
