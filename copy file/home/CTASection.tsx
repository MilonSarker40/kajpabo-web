import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Users } from "lucide-react";

export default function CTASection() {
  return (
    <section className="container-main py-16">
      <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 sm:px-12 lg:px-16 lg:py-16">
        {/* Background Decoration */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        {/* Content */}
        <div className="relative mx-auto max-w-3xl text-center">
          <span className="inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-semibold text-indigo-200">
            Start Your Journey Today
          </span>

          <h2 className="mt-6 text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
            Ready to Find Your Next Opportunity?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-white/60 sm:text-base">
            Join KajPabo AI and connect with the right people, projects, and
            career opportunities. Build your career or find talented
            professionals for your business.
          </p>

          {/* Action Buttons */}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/register?role=EMPLOYEE"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-indigo-hover"
            >
              <Users size={18} />
              Join as Employee
              <ArrowRight size={16} />
            </Link>

            <Link
              href="/register?role=CLIENT"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <BriefcaseBusiness size={18} />
              Hire Employees
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
