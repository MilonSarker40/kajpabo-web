"use client";

import { useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";

import SkillList from "@/components/skills/SkillList";
import { useAuthStore } from "@/modules/auth/auth.store";

const CREATE_URL = "/dashboard/employee/my-skills/create";

const benefits = [
  {
    icon: CheckCircle2,
    title: "Reviewed Services",
    description: "Browse services approved by the marketplace.",
  },
  {
    icon: Wallet,
    title: "Flexible Pricing",
    description: "Explore hourly, fixed-price and negotiable services.",
  },
  {
    icon: SlidersHorizontal,
    title: "Find the Right Skills",
    description: "Filter by category, location and work mode.",
  },
];

export default function SkillsMarketplacePage() {
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const hydrate = useAuthStore((state) => state.hydrate);

  useEffect(() => {
    if (!useAuthStore.getState().isInitialized)
      void hydrate().catch(() => undefined);
  }, [hydrate]);

  const isEmployee =
    isAuthenticated && user?.role === "EMPLOYEE" && Boolean(user.id);
  const isGuest = !isAuthenticated || !user;
  const canShowProviderAction = isInitialized && (isEmployee || isGuest);
  const providerHref = isEmployee ? CREATE_URL : "/register";
  const providerLabel = isEmployee
    ? "Publish a Service"
    : "Become a Service Provider";

  return (
    <main className="min-h-screen bg-slate-50">
      <section className="relative isolate overflow-hidden bg-slate-950">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -right-24 -top-40 size-[420px] rounded-full bg-indigo-500/25 blur-3xl" />
          <div className="absolute -bottom-44 left-1/4 size-[360px] rounded-full bg-blue-500/15 blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find skilled professionals for your next project.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
              Discover services across development, design, marketing and more.
              Compare expertise, pricing and availability to find the right
              person for the job.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
              <Link
                href="#explore-services"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-500 focus-visible:outline-2 focus-visible:outline-white"
              >
                Explore Services <ArrowRight size={17} aria-hidden="true" />
              </Link>
              {!isInitialized ? (
                <div
                  aria-label="Loading account actions"
                  role="status"
                  className="h-12 w-full animate-pulse rounded-xl bg-white/10 sm:w-52"
                />
              ) : canShowProviderAction ? (
                <Link
                  href={providerHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <BriefcaseBusiness size={17} aria-hidden="true" />{" "}
                  {providerLabel}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Marketplace benefits"
        className="relative mx-auto -mt-5 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 sm:p-6">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Icon size={20} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        id="explore-services"
        aria-labelledby="services-heading"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <header className="mb-6">
          <h2
            id="services-heading"
            className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl"
          >
            Explore Skill Services
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Search and compare approved services from independent professionals.
          </p>
        </header>

        {/* The list owns all search filters, requests, loading and pagination. */}
        <SkillList />
      </section>

      {canShowProviderAction && (
        <section className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 rounded-2xl bg-indigo-50 p-6 sm:p-8 md:flex-row md:items-center">
              <div>
                <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                  Turn your skills into opportunities.
                </h2>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                  Publish a service, showcase your work and connect with clients
                  looking for your expertise.
                </p>
              </div>
              <Link
                href={providerHref}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                {providerLabel} <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
