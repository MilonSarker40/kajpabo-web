"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Loader2,
  ShieldAlert,
} from "lucide-react";

import SkillForm from "@/components/skills/SkillForm";
import { useAuthStore } from "@/modules/auth/auth.store";

import type { SkillService } from "@/modules/skills/skill.types";

const MY_SKILLS_URL = "/dashboard/employee/my-skills";

export default function CreateSkillPage() {
  const router = useRouter();

  // The dashboard layout is responsible for initializing authentication.
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const canAccess =
    isInitialized &&
    isAuthenticated &&
    user?.role === "EMPLOYEE" &&
    Boolean(user?.id);

  function handleSuccess(skill: SkillService) {
    // Only leave the form after a successful submission or approved save.
    if (skill.status === "PENDING" || skill.status === "APPROVED") {
      router.replace(MY_SKILLS_URL);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      <Link
        href={MY_SKILLS_URL}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Skills
      </Link>

      <header className="flex items-start gap-4 sm:items-center">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 sm:size-14">
          <BriefcaseBusiness size={25} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Publish a Skill Service
          </h1>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Showcase your expertise, set your pricing and submit your service
            for admin review.
          </p>
        </div>
      </header>

      {!isInitialized ? (
        <div
          role="status"
          className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"
        >
          <Loader2
            size={26}
            aria-hidden="true"
            className="mx-auto mb-3 animate-spin text-indigo-600"
          />
          Loading your account...
        </div>
      ) : !canAccess ? (
        <div
          role="alert"
          className="rounded-2xl border border-slate-200 bg-white p-6 text-center sm:p-10"
        >
          <ShieldAlert
            size={32}
            className="mx-auto text-amber-500"
            aria-hidden="true"
          />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            Employee account required
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Only signed-in employees can publish skill services.
          </p>
          <Link
            href={isAuthenticated ? "/dashboard" : "/login"}
            className="mt-5 inline-flex rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            {isAuthenticated ? "Go to Dashboard" : "Sign in"}
          </Link>
        </div>
      ) : (
        <SkillForm key={user?.id} onSuccess={handleSuccess} />
      )}
    </section>
  );
}
