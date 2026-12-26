"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  SearchX,
} from "lucide-react";

import { useSkillStore } from "@/modules/skills/skill.store";
import { SKILL_LIMITS } from "@/modules/skills/skill.constants";
import type {
  ServicePricingType,
  ServiceWorkMode,
  SkillSearchParams,
} from "@/modules/skills/skill.types";

import SkillCard from "./SkillCard";
import SkillFilters from "./SkillFilters";

interface FilterState {
  search: string;
  category: string;
  district: string;
  workMode: ServiceWorkMode | "";
  pricingType: ServicePricingType | "";
}

const EMPTY_FILTERS: FilterState = {
  search: "",
  category: "",
  district: "",
  workMode: "",
  pricingType: "",
};

const pagingClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40";

function LoadingCards() {
  return (
    <div
      role="status"
      aria-label="Loading services"
      className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          aria-hidden="true"
          key={index}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <div className="aspect-[16/10] animate-pulse bg-slate-100 motion-reduce:animate-none" />
          <div className="space-y-4 p-5">
            <div className="h-4 w-3/4 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
            <div className="h-3 w-full animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
            <div className="flex gap-2">
              {Array.from({ length: 3 }, (_, i) => (
                <div
                  key={i}
                  className="h-6 w-16 animate-pulse rounded bg-slate-100 motion-reduce:animate-none"
                />
              ))}
            </div>
            <div className="h-10 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SkillList() {
  const skills = useSkillStore((state) => state.skills);
  const pagination = useSkillStore((state) => state.pagination);
  const publicLoading = useSkillStore((state) => state.publicLoading);
  const publicError = useSkillStore((state) => state.publicError);
  const publicStale = useSkillStore((state) => state.publicStale);
  const fetchSkills = useSkillStore((state) => state.fetchSkills);

  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  // A new revision lets us distinguish a refreshed or revisited query from old results.
  const [revision, setRevision] = useState(0);
  const [completedKey, setCompletedKey] = useState<string | null>(null);

  const q = filters.search.trim();
  const category = filters.category.trim();
  const district = filters.district.trim();

  const params = useMemo<SkillSearchParams>(
    () => ({
      page,
      limit: SKILL_LIMITS.pageSize,
      q: q || undefined,
      category: category || undefined,
      district: district || undefined,
      workMode: filters.workMode || undefined,
      pricingType: filters.pricingType || undefined,
    }),
    [page, q, category, district, filters.workMode, filters.pricingType],
  );

  const requestKey = JSON.stringify([params, revision]);
  const loading = publicLoading || completedKey !== requestKey;

  // Cancel pending debounce timers and ignore obsolete local completions.
  // The store also guards against stale network responses.
  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(() => {
      void fetchSkills(params).then(
        () => {
          if (cancelled) return;

          const result = useSkillStore.getState().pagination;
          const lastPage = Math.max(1, result?.totalPages ?? 1);

          // Handle an out-of-range page after service availability changes.
          if (result && (params.page ?? 1) > lastPage) {
            setPage(lastPage);
            setRevision((value) => value + 1);
            return;
          }

          setCompletedKey(requestKey);
        },
        () => {
          if (!cancelled) setCompletedKey(requestKey);
        },
      );
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [fetchSkills, params, requestKey]);

  function changeFilter<K extends keyof FilterState>(
    key: K,
    value: FilterState[K],
  ) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
    setRevision((previous) => previous + 1);
  }

  function resetFilters() {
    setFilters({ ...EMPTY_FILTERS });
    setPage(1);
    setRevision((previous) => previous + 1);
  }

  function refresh() {
    setRevision((previous) => previous + 1);
  }

  function changePage(nextPage: number) {
    if (
      loading ||
      nextPage < 1 ||
      nextPage === page ||
      (pagination && nextPage > pagination.totalPages)
    )
      return;

    setPage(nextPage);
    setRevision((previous) => previous + 1);
  }

  const visibleSkills = useMemo(
    () => skills.filter((skill) => skill.status === "APPROVED"),
    [skills],
  );
  const total = pagination?.total ?? 0;
  const totalPages = pagination?.totalPages ?? 0;
  const hasFilters = Boolean(
    q || category || district || filters.workMode || filters.pricingType,
  );

  return (
    <div className="space-y-6">
      <SkillFilters
        search={filters.search}
        category={filters.category}
        district={filters.district}
        workMode={filters.workMode}
        pricingType={filters.pricingType}
        onSearchChange={(value) => changeFilter("search", value)}
        onCategoryChange={(value) => changeFilter("category", value)}
        onDistrictChange={(value) => changeFilter("district", value)}
        onWorkModeChange={(value) => changeFilter("workMode", value)}
        onPricingTypeChange={(value) => changeFilter("pricingType", value)}
        onReset={resetFilters}
      />

      {!loading && !publicError && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-sm text-slate-500">
            {publicStale ? (
              "Service availability has changed. Refresh for current results."
            ) : (
              <>
                <strong className="font-semibold text-slate-800">
                  {total.toLocaleString("en-BD")}
                </strong>{" "}
                {total === 1 ? "service" : "services"} found
              </>
            )}
          </p>
          <button
            type="button"
            onClick={refresh}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <RefreshCw size={14} aria-hidden="true" /> Refresh
          </button>
        </div>
      )}

      {loading ? (
        <LoadingCards />
      ) : publicError ? (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center sm:p-10"
        >
          <AlertCircle
            size={28}
            className="mx-auto text-red-500"
            aria-hidden="true"
          />
          <h3 className="mt-3 font-semibold text-red-900">
            Unable to load services
          </h3>
          <p className="mt-1 text-sm text-red-700">{publicError}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-4 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      ) : visibleSkills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center sm:p-14">
          <div className="mx-auto flex size-14 items-center justify-center rounded-xl bg-indigo-50 text-indigo-400">
            <SearchX size={27} aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            No services found
          </h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            {hasFilters
              ? "Try another search term or change your filters."
              : publicStale
                ? "Service availability has changed. Refresh the results."
                : "There are no approved services to display right now."}
          </p>
          {(hasFilters || publicStale) && (
            <button
              type="button"
              onClick={hasFilters ? resetFilters : refresh}
              className="mt-4 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              {hasFilters ? "Reset filters" : "Refresh services"}
            </button>
          )}
        </div>
      ) : (
        <div className="grid items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleSkills.map((skill) => (
            <SkillCard key={skill.id} skill={skill} />
          ))}
        </div>
      )}

      {!loading && !publicError && totalPages > 1 && (
        <nav
          aria-label="Services pagination"
          className="flex flex-wrap items-center justify-center gap-3 pt-3"
        >
          <button
            type="button"
            disabled={page <= 1 || publicStale}
            onClick={() => changePage(page - 1)}
            className={pagingClass}
          >
            <ArrowLeft size={15} aria-hidden="true" /> Previous
          </button>
          <span className="text-sm text-slate-500">
            Page <span className="font-semibold text-slate-800">{page}</span> of{" "}
            {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || publicStale}
            onClick={() => changePage(page + 1)}
            className={pagingClass}
          >
            Next <ArrowRight size={15} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
