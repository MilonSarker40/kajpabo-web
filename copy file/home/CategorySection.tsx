"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  Code2,
  Palette,
  Megaphone,
  PenTool,
  Calculator,
  Headphones,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
} from "lucide-react";

import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";

import "swiper/css";

interface Category {
  id: string;
  name: string;
  slug: string;
  jobsCount: number;
}

interface CategorySectionProps {
  categories: Category[];
}

const categoryIcons = [
  Code2,
  Palette,
  Megaphone,
  PenTool,
  Calculator,
  Headphones,
];

const categoryColors = [
  {
    icon: "bg-violet-100 text-violet-600",
    gradient: "from-violet-500 to-indigo-500",
  },
  {
    icon: "bg-pink-100 text-pink-600",
    gradient: "from-pink-500 to-rose-500",
  },
  {
    icon: "bg-orange-100 text-orange-600",
    gradient: "from-orange-400 to-amber-500",
  },
  {
    icon: "bg-blue-100 text-blue-600",
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    icon: "bg-emerald-100 text-emerald-600",
    gradient: "from-emerald-400 to-teal-500",
  },
  {
    icon: "bg-rose-100 text-rose-600",
    gradient: "from-rose-500 to-pink-500",
  },
];

export default function CategorySection({ categories }: CategorySectionProps) {
  const swiperRef = useRef<SwiperType | null>(null);

  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(135deg,#faf8ff_0%,#f1edff_32%,#fff4fa_68%,#eef2ff_100%)] py-14 sm:py-16 lg:py-20">
      {/* Background Glow Effects */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_10%_10%,rgba(167,139,250,0.20),transparent_38%),radial-gradient(ellipse_at_90%_20%,rgba(244,114,182,0.15),transparent_35%),radial-gradient(ellipse_at_50%_100%,rgba(129,140,248,0.18),transparent_40%)]" />

      <div className="pointer-events-none absolute -left-32 -top-24 h-[400px] w-[400px] rounded-full bg-violet-300/30 blur-[120px]" />

      <div className="pointer-events-none absolute -right-32 top-1/4 h-[420px] w-[420px] rounded-full bg-fuchsia-200/30 blur-[130px]" />

      <div className="pointer-events-none absolute bottom-[-150px] left-1/3 h-[350px] w-[350px] rounded-full bg-indigo-200/30 blur-[120px]" />

      {/* Square Grid Line Background */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(139,92,246,0.20) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(139,92,246,0.20) 1px, transparent 1px)
          `,
          backgroundSize: "45px 45px",
          maskImage:
            "linear-gradient(to bottom, black 0%, black 65%, transparent 100%)",
        }}
      />

      {/* Main Container */}
      <div className="relative z-10 mx-auto w-full max-w-7xl overflow-hidden px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-200/80 bg-white/70 px-3.5 py-2 shadow-sm backdrop-blur-md">
              <BriefcaseBusiness size={14} className="text-violet-600" />

              <span className="text-xs font-semibold text-violet-700">
                Job Categories
              </span>
            </div>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Find Jobs by
              <span className="ml-2 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Category
              </span>
            </h2>

            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Choose a category and find your next job.
            </p>
          </div>

          {/* Slider Navigation */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => swiperRef.current?.slidePrev()}
              aria-label="Previous categories"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-violet-200 bg-white/80 text-slate-700 shadow-sm backdrop-blur transition hover:border-violet-400 hover:bg-violet-600 hover:text-white"
            >
              <ArrowLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() => swiperRef.current?.slideNext()}
              aria-label="Next categories"
              className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-300/40 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </div>

        {/* Category Slider */}
        {categories.length === 0 ? (
          <div className="rounded-2xl border border-violet-100 bg-white/80 px-6 py-12 text-center shadow-sm backdrop-blur">
            <BriefcaseBusiness size={32} className="mx-auto text-violet-500" />

            <h3 className="mt-4 text-lg font-bold text-slate-900">
              No Categories Available
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Categories will appear here soon.
            </p>
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-hidden rounded-2xl">
            <Swiper
              modules={[Autoplay]}
              onSwiper={(swiper) => {
                swiperRef.current = swiper;
              }}
              slidesPerView={1.35}
              spaceBetween={14}
              speed={700}
              autoplay={{
                delay: 3500,
                disableOnInteraction: false,
                pauseOnMouseEnter: true,
              }}
              breakpoints={{
                480: {
                  slidesPerView: 2,
                  spaceBetween: 16,
                },
                640: {
                  slidesPerView: 3,
                  spaceBetween: 18,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 20,
                },
                1280: {
                  slidesPerView: 5,
                  spaceBetween: 20,
                },
              }}
              className="!w-full !overflow-hidden"
            >
              {categories.map((category, index) => {
                const Icon = categoryIcons[index % categoryIcons.length];

                const color = categoryColors[index % categoryColors.length];

                return (
                  <SwiperSlide key={category.id} className="!h-auto">
                    <Link
                      href={`/jobs?category=${encodeURIComponent(
                        category.slug,
                      )}`}
                      className="group relative flex h-full min-h-[205px] flex-col overflow-hidden rounded-2xl border-2 border-violet-200/80 bg-white/90 p-5 shadow-[0_4px_15px_rgba(109,40,217,0.06)] backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-500 hover:bg-white hover:shadow-[0_12px_30px_rgba(109,40,217,0.16)] sm:p-6"
                    >
                      {/* Inner Border */}
                      <div className="pointer-events-none absolute inset-[5px] rounded-xl border border-violet-100/80 transition-colors duration-300 group-hover:border-violet-200" />

                      {/* Card Glow */}
                      <div className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-violet-200/30 blur-3xl transition-all duration-500 group-hover:bg-violet-300/50" />

                      {/* Icon */}
                      <div className="relative flex items-center justify-between">
                        <div
                          className={`flex h-14 w-14 items-center justify-center rounded-[18px] ${color.icon} transition-all duration-300 group-hover:scale-105 group-hover:bg-gradient-to-br ${color.gradient} group-hover:text-white`}
                        >
                          <Icon size={26} strokeWidth={1.8} />
                        </div>

                        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-100 bg-slate-50 text-slate-400 transition-all group-hover:border-violet-500 group-hover:bg-violet-600 group-hover:text-white">
                          <ArrowUpRight size={17} />
                        </div>
                      </div>

                      {/* Category Name */}
                      <div className="relative mt-7">
                        <h3 className="line-clamp-2 min-h-[48px] text-lg font-bold leading-6 text-slate-800 transition-colors group-hover:text-violet-700">
                          {category.name}
                        </h3>

                        <div className="mt-3 inline-flex items-center gap-2 rounded-lg border border-violet-100 bg-violet-50/80 px-3 py-2 text-xs font-semibold text-violet-700 transition-colors group-hover:border-violet-200 group-hover:bg-violet-100">
                          <BriefcaseBusiness size={13} />
                          {category.jobsCount.toLocaleString("en-US")} Jobs
                        </div>
                      </div>

                      {/* Bottom Accent */}
                      <div
                        className={`absolute bottom-0 left-0 h-[3px] w-0 bg-gradient-to-r ${color.gradient} transition-all duration-500 group-hover:w-full`}
                      />
                    </Link>
                  </SwiperSlide>
                );
              })}
            </Swiper>
          </div>
        )}

        {/* Explore All Jobs Button */}
        <div className="mt-10 flex justify-center">
          <Link
            href="/jobs"
            className="group inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-violet-300/40 transition-all duration-300 hover:-translate-y-1 hover:from-violet-500 hover:to-indigo-500 hover:shadow-xl hover:shadow-violet-300/50"
          >
            Explore All Jobs
            <ArrowRight
              size={17}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
