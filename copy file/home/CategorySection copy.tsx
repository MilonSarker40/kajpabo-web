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
import { Navigation, Autoplay } from "swiper/modules";

import type { Swiper as SwiperType } from "swiper";

import "swiper/css";
import "swiper/css/navigation";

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
    bg: "bg-violet-100",
    color: "text-violet-600",
    gradient: "from-violet-500 to-purple-600",
  },
  {
    bg: "bg-pink-100",
    color: "text-pink-600",
    gradient: "from-pink-500 to-rose-500",
  },
  {
    bg: "bg-orange-100",
    color: "text-orange-600",
    gradient: "from-orange-400 to-amber-500",
  },
  {
    bg: "bg-blue-100",
    color: "text-blue-600",
    gradient: "from-blue-500 to-indigo-500",
  },
  {
    bg: "bg-emerald-100",
    color: "text-emerald-600",
    gradient: "from-emerald-400 to-teal-500",
  },
  {
    bg: "bg-rose-100",
    color: "text-rose-600",
    gradient: "from-rose-500 to-pink-500",
  },
];

export default function CategorySection({ categories }: CategorySectionProps) {
  const swiperRef = useRef<SwiperType | null>(null);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#f5f0ff] via-[#f8f6ff] to-[#eeeaff] py-16 sm:py-20 lg:py-24">
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-purple-300/20 blur-[100px]" />

      <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-indigo-300/20 blur-[100px]" />

      {/* Main Container */}
      <div className="max-w-7xl m-auto relative z-10">
        {/* Section Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end lg:mb-12">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-purple-700 shadow-sm">
              <BriefcaseBusiness size={15} />
              Explore Opportunities
            </span>

            <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#17143b] sm:text-4xl lg:text-5xl">
              Explore Job
              <span className="block bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                Categories
              </span>
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-7 text-gray-600 sm:text-base">
              Discover exciting career opportunities and find the perfect job
              based on your professional skills.
            </p>
          </div>

          {/* Navigation */}
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <Link
              href="/jobs"
              className="inline-flex items-center gap-2 rounded-full border border-purple-200 bg-white px-5 py-3 text-sm font-bold text-purple-700 shadow-sm transition hover:border-purple-500 hover:bg-purple-600 hover:text-white"
            >
              View All Categories
              <ArrowRight size={17} />
            </Link>

            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={() => swiperRef.current?.slidePrev()}
                aria-label="Previous categories"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-purple-200 bg-white text-purple-700 shadow-sm transition hover:bg-purple-600 hover:text-white"
              >
                <ArrowLeft size={19} />
              </button>

              <button
                type="button"
                onClick={() => swiperRef.current?.slideNext()}
                aria-label="Next categories"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-purple-600 text-white shadow-lg shadow-purple-200 transition hover:bg-purple-700"
              >
                <ArrowRight size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* Category Slider */}
        {categories.length === 0 ? (
          <div className="rounded-3xl border border-purple-100 bg-white/80 p-12 text-center shadow-sm">
            <BriefcaseBusiness size={40} className="mx-auto text-purple-400" />

            <h3 className="mt-4 text-lg font-bold text-[#17143b]">
              No Categories Available
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Job categories will appear here soon.
            </p>
          </div>
        ) : (
          <Swiper
            modules={[Navigation, Autoplay]}
            onSwiper={(swiper) => {
              swiperRef.current = swiper;
            }}
            slidesPerView={2}
            spaceBetween={14}
            speed={650}
            autoplay={{
              delay: 3500,
              disableOnInteraction: false,
              pauseOnMouseEnter: true,
            }}
            breakpoints={{
              480: {
                slidesPerView: 2,
                spaceBetween: 18,
              },
              640: {
                slidesPerView: 3,
                spaceBetween: 20,
              },
              1024: {
                slidesPerView: 4,
                spaceBetween: 22,
              },
              1280: {
                slidesPerView: 5,
                spaceBetween: 24,
              },
            }}
            className="!overflow-visible"
          >
            {categories.map((category, index) => {
              const Icon = categoryIcons[index % categoryIcons.length];

              const color = categoryColors[index % categoryColors.length];

              return (
                <SwiperSlide key={category.id} className="h-auto">
                  <Link
                    href={`/jobs?category=${encodeURIComponent(category.slug)}`}
                    className="group relative flex h-full min-h-[215px] flex-col overflow-hidden rounded-3xl border border-white bg-white/90 p-5 shadow-sm transition-all duration-300 hover:-translate-y-2 hover:border-purple-200 hover:shadow-xl hover:shadow-purple-200/50 sm:p-6"
                  >
                    {/* Hover Background */}
                    <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-purple-100/50 transition-transform duration-500 group-hover:scale-[2.5]" />

                    {/* Icon & Arrow */}
                    <div className="relative flex items-center justify-between">
                      <div
                        className={`flex h-14 w-14 items-center justify-center rounded-2xl ${color.bg} ${color.color} transition-all duration-300 group-hover:scale-110 group-hover:bg-gradient-to-br ${color.gradient} group-hover:text-white`}
                      >
                        <Icon size={27} strokeWidth={1.8} />
                      </div>

                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-50 text-gray-400 transition-all duration-300 group-hover:bg-purple-600 group-hover:text-white">
                        <ArrowUpRight size={19} />
                      </div>
                    </div>

                    {/* Category Information */}
                    <div className="relative mt-7">
                      <h3 className="line-clamp-2 text-base font-bold text-[#17143b] transition-colors group-hover:text-purple-700 sm:text-lg">
                        {category.name}
                      </h3>

                      <div className="mt-3 flex items-center gap-2">
                        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-bold text-purple-700">
                          {category.jobsCount.toLocaleString("en-US")} Jobs
                        </span>
                      </div>
                    </div>

                    {/* Bottom Accent */}
                    <div className="absolute bottom-0 left-0 h-1 w-0 rounded-full bg-gradient-to-r from-purple-600 to-indigo-500 transition-all duration-500 group-hover:w-full" />
                  </Link>
                </SwiperSlide>
              );
            })}
          </Swiper>
        )}

        {/* Bottom Information */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-gray-500 sm:mt-12 sm:text-sm">
          <span className="h-2 w-2 rounded-full bg-green-500" />
          Explore different skills and discover your next opportunity.
        </div>
      </div>
    </section>
  );
}
