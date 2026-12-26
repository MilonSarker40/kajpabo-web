"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  Pencil,
  ShieldAlert,
} from "lucide-react";

import SkillForm from "@/components/skills/SkillForm";
import SkillStatusBadge from "@/components/skills/SkillStatusBadge";
import { useAuthStore } from "@/modules/auth/auth.store";
import skillApi from "@/modules/skills/skill.api";
import { canEditSkill } from "@/modules/skills/skill.constants";
import type { SkillService } from "@/modules/skills/skill.types";

const MY_SKILLS_URL = "/dashboard/employee/my-skills";

type LoadResult =
  | { kind: "ready"; skill: SkillService }
  | { kind: "not-found" }
  | { kind: "error"; message: string }
  | { kind: "loading" };

function EditService({ id, userId }: { id: string; userId: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;

    // The public details endpoint returns approved services only.
    // Load the authenticated employee's records instead, including drafts.
    void skillApi.getMySkills().then(
      (items) => {
        if (cancelled) return;
        const skill = items.find(
          (item) => item.id === id && item.userId === userId,
        );
        setResult(skill ? { kind: "ready", skill } : { kind: "not-found" });
      },
      () => {
        if (!cancelled) {
          setResult({
            kind: "error",
            message: "Unable to load your service. Please try again.",
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [id, userId, attempt]);

  function retry() {
    setResult({ kind: "loading" });
    setAttempt((value) => value + 1);
  }

  if (result.kind === "loading") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"
      >
        <Loader2
          size={26}
          className="mx-auto mb-3 animate-spin text-indigo-600"
          aria-hidden="true"
        />
        Loading service information...
      </div>
    );
  }

  if (result.kind === "error") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800"
      >
        <p className="flex items-center gap-2 text-sm">
          <AlertCircle size={18} /> {result.message}
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (result.kind === "not-found") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
        <h2 className="font-bold text-slate-900">Service Not Found</h2>
        <p className="mt-2 text-sm text-slate-500">
          This service does not exist in your account.
        </p>
        <Link
          href={MY_SKILLS_URL}
          className="mt-5 inline-flex rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white"
        >
          Go to My Skills
        </Link>
      </div>
    );
  }

  const { skill } = result;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="min-w-0 break-words text-sm font-semibold text-slate-800">
          {skill.title || "Untitled service"}
        </p>
        <SkillStatusBadge status={skill.status} />
      </div>

      {!canEditSkill(skill.status) ? (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-6"
        >
          <h2 className="font-bold text-amber-900">
            {skill.status === "PAUSED"
              ? "Service Paused"
              : "Service Under Review"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-amber-800">
            {skill.status === "PAUSED"
              ? "Resume the service from My Skills before editing it."
              : "Wait for the admin review to finish before editing this service."}
          </p>
          <Link
            href={MY_SKILLS_URL}
            className="mt-4 inline-flex text-sm font-semibold text-amber-900 underline"
          >
            Back to My Skills
          </Link>
        </div>
      ) : (
        <>
          {skill.status === "REJECTED" && skill.rejectionReason && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <h2 className="text-sm font-bold text-red-800">Admin Feedback</h2>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-red-700">
                {skill.rejectionReason}
              </p>
            </div>
          )}

          {skill.status === "APPROVED" && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-800"
            >
              Saving changes to an approved service will send it back for admin
              review. It will no longer appear publicly until approved again.
            </div>
          )}

          <SkillForm
            key={skill.id}
            initialData={skill}
            onSuccess={() => router.replace(MY_SKILLS_URL)}
          />
        </>
      )}
    </div>
  );
}

export default function EditSkillPage() {
  const { id } = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <section className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      <Link
        href={MY_SKILLS_URL}
        className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to My Skills
      </Link>

      <header className="flex items-start gap-4 sm:items-center">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 sm:size-14">
          <Pencil size={24} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Edit Skill Service
          </h1>
          <p className="mt-1 text-sm leading-6 text-slate-500">
            Update your service information, pricing and availability.
          </p>
        </div>
      </header>

      {!isInitialized ? (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"
        >
          <Loader2
            size={26}
            className="mx-auto mb-3 animate-spin text-indigo-600"
            aria-hidden="true"
          />{" "}
          Loading your account...
        </div>
      ) : !isAuthenticated || user?.role !== "EMPLOYEE" || !user.id ? (
        <div
          role="alert"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center"
        >
          <ShieldAlert
            size={28}
            className="mx-auto text-amber-500"
            aria-hidden="true"
          />
          <p className="mt-3 font-semibold text-slate-800">
            Only signed-in employees can edit their own services.
          </p>
          <Link
            href={isAuthenticated ? "/dashboard" : "/login"}
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            {isAuthenticated ? "Go to Dashboard" : "Sign in"}
          </Link>
        </div>
      ) : !id ? (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          Invalid service ID.
        </p>
      ) : (
        <EditService
          key={JSON.stringify([user.id, id])}
          id={id}
          userId={user.id}
        />
      )}
    </section>
  );
}
