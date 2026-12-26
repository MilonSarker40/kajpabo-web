import Link from "next/link";
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Code2,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

import SkillList from "@/components/skills/SkillList";

const marketplaceBenefits = [
  {
    icon: ShieldCheck,
    title: "Verified Professionals",
    description: "Discover trusted service providers.",
  },
  {
    icon: Zap,
    title: "Flexible Hiring",
    description: "Find the right talent for your budget.",
  },
  {
    icon: BriefcaseBusiness,
    title: "Quality Services",
    description: "Explore services across multiple fields.",
  },
];

const popularCategories = [
  {
    icon: Code2,
    title: "Development",
    description: "Web & software",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: Palette,
    title: "Design",
    description: "Creative solutions",
    color: "bg-purple-50 text-purple-600",
  },
  {
    icon: TrendingUp,
    title: "Marketing",
    description: "Grow your business",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Sparkles,
    title: "Creative",
    description: "Content & media",
    color: "bg-amber-50 text-amber-600",
  },
];

export default function SkillsMarketplacePage() {
  return (
    <main className="min-h-screen bg-[#f8fafc]">
      {/* ========================================
          HERO SECTION
      ======================================== */}

      <section className="relative isolate overflow-hidden bg-[#101b3b]">
        {/* Background Decorations */}
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -right-32 -top-40 h-[500px] w-[500px] rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="absolute -bottom-48 left-1/4 h-[450px] w-[450px] rounded-full bg-blue-500/20 blur-3xl" />

          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
          />
        </div>

        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
            {/* Hero Content */}
            <div className="max-w-2xl">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-300/20 bg-indigo-400/10 px-4 py-2 text-xs font-semibold tracking-wide text-indigo-200">
                <Sparkles className="size-4" />
                KAJPABO AI SKILL MARKETPLACE
              </div>

              <h1 className="text-4xl font-extrabold leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Find the right
                <span className="block bg-gradient-to-r from-blue-300 via-indigo-300 to-purple-300 bg-clip-text text-transparent">
                  talent. Get work
                </span>
                done better.
              </h1>

              <p className="mt-6 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
                Discover talented professionals, explore quality services and
                connect with the right people to bring your ideas to life.
              </p>

              {/* CTA */}
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="#explore-services"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#172554] shadow-xl shadow-black/10 transition hover:-translate-y-0.5 hover:bg-blue-50"
                >
                  Explore Services
                  <ArrowRight className="size-4" />
                </Link>

                <Link
                  href="/dashboard/employee/my-skills/create"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur transition hover:border-white/40 hover:bg-white/15"
                >
                  Publish Your Service
                  <BriefcaseBusiness className="size-4" />
                </Link>
              </div>

              {/* Trust Points */}
              <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3">
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Trusted Professionals
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Flexible Pricing
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="size-4 text-emerald-400" />
                  Direct Communication
                </div>
              </div>
            </div>

            {/* Hero Visual */}
            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-indigo-500/30 to-blue-500/10 blur-2xl" />

              <div className="relative rounded-[2rem] border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur-xl sm:p-7">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-indigo-200">
                      DISCOVER OPPORTUNITIES
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-white">
                      Explore talent
                    </h2>
                  </div>

                  <div className="flex size-11 items-center justify-center rounded-xl bg-indigo-400/20 text-indigo-200">
                    <Users className="size-6" />
                  </div>
                </div>

                {/* Search Preview */}
                <div className="mt-7 flex items-center gap-3 rounded-xl border border-white/10 bg-white/10 px-4 py-4">
                  <Search className="size-5 text-indigo-200" />

                  <span className="text-sm text-slate-300">
                    Find a service or professional...
                  </span>
                </div>

                {/* Category Preview */}
                <div className="mt-6">
                  <p className="mb-4 text-sm font-semibold text-white">
                    Popular service categories
                  </p>

                  <div className="grid grid-cols-2 gap-3">
                    {popularCategories.map((category) => {
                      const Icon = category.icon;

                      return (
                        <div
                          key={category.title}
                          className="rounded-xl border border-white/10 bg-white/[0.06] p-4 transition hover:bg-white/10"
                        >
                          <div
                            className={`mb-3 flex size-10 items-center justify-center rounded-xl ${category.color}`}
                          >
                            <Icon className="size-5" />
                          </div>

                          <p className="text-sm font-bold text-white">
                            {category.title}
                          </p>

                          <p className="mt-1 text-xs text-slate-400">
                            {category.description}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Note */}
                <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-400/15 bg-emerald-400/10 p-4">
                  <ShieldCheck className="size-6 shrink-0 text-emerald-300" />

                  <div>
                    <p className="text-sm font-semibold text-white">
                      Build with confidence
                    </p>

                    <p className="mt-1 text-xs text-slate-300">
                      Find professionals for your next project.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================
          BENEFITS SECTION
      ======================================== */}

      <section className="relative z-10 mx-auto -mt-1 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3 sm:p-7">
          {marketplaceBenefits.map((benefit, index) => {
            const Icon = benefit.icon;

            return (
              <div
                key={benefit.title}
                className={`flex items-start gap-4 ${
                  index !== 0 ? "sm:border-l sm:border-slate-100 sm:pl-6" : ""
                }`}
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="size-6" />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {benefit.title}
                  </h3>

                  <p className="mt-1 text-xs leading-6 text-slate-500">
                    {benefit.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ========================================
          MARKETPLACE SERVICES
      ======================================== */}

      <section
        id="explore-services"
        className="mx-auto max-w-7xl scroll-mt-8 px-4 py-16 sm:px-6 lg:px-8 lg:py-20"
      >
        {/* Section Heading */}
        <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Sparkles className="size-4" />
              Explore the marketplace
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Find services that move
              <span className="text-indigo-600"> you forward.</span>
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500">
              Browse approved services from talented professionals and find the
              expertise your project needs.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-sm font-medium text-slate-500">
            <ShieldCheck className="size-4 text-emerald-500" />
            Quality-focused marketplace
          </div>
        </div>

        {/* Existing Skill List */}
        <SkillList />
      </section>

      {/* ========================================
          BOTTOM CTA
      ======================================== */}

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-700 to-[#172554] px-6 py-10 sm:px-10 lg:px-14 lg:py-12">
            <div className="absolute -right-20 -top-32 size-80 rounded-full bg-white/10 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-200">
                  <Sparkles className="size-4" />
                  Grow with KajPabo
                </div>

                <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                  Have a skill worth sharing?
                </h2>

                <p className="mt-3 text-sm leading-7 text-blue-100">
                  Showcase your expertise, publish your service and connect with
                  clients looking for your skills.
                </p>
              </div>

              <Link
                href="/dashboard/employee/my-skills/create"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-blue-50"
              >
                Start Selling Your Skills
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
