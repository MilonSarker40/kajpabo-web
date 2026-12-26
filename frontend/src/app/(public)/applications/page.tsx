"use client";

import { useEffect } from "react";
import Link from "next/link";

import { useApplicationStore } from "@/modules/applications/application.store";

import ApplicationStatusBadge from "@/components/applications/ApplicationStatusBadge";

export default function MyApplicationsPage() {
  const {
    applications,
    loading,
    error,
    fetchMyApplications,
    withdrawApplication,
  } = useApplicationStore();

  useEffect(() => {
    void fetchMyApplications().catch(() => undefined);
  }, [fetchMyApplications]);

  async function handleWithdraw(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to withdraw this application?",
    );

    if (!confirmed) return;

    try {
      await withdrawApplication(id);
    } catch {
      // Store handles the API error.
    }
  }

  if (loading && applications.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Loading applications...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>

        <p className="mt-2 text-sm text-gray-500">
          Track and manage your submitted job applications.
        </p>
      </div>

      {error && (
        <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {applications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-2xl">
            📄
          </div>

          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            No applications yet
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            You have not applied for any jobs yet.
          </p>

          <Link
            href="/jobs"
            className="mt-5 inline-flex rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse Jobs
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => {
            const canWithdraw = [
              "PENDING",
              "REVIEWING",
              "SHORTLISTED",
              "INTERVIEW",
            ].includes(application.status);

            return (
              <div
                key={application.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {application.job?.title || "Job application"}
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                      {application.job?.client?.name || "Employer"}
                    </p>

                    <p className="mt-2 text-xs text-gray-400">
                      Applied on{" "}
                      {new Date(application.appliedAt).toLocaleDateString(
                        "en-BD",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </p>
                  </div>

                  <ApplicationStatusBadge status={application.status} />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-gray-100 pt-4">
                  {application.job?.slug && (
                    <Link
                      href={`/jobs/${application.job.slug}`}
                      className="text-sm font-semibold text-blue-600 hover:underline"
                    >
                      View Job
                    </Link>
                  )}

                  {canWithdraw && (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(application.id)}
                      className="text-sm font-semibold text-red-600 hover:underline"
                    >
                      Withdraw Application
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
