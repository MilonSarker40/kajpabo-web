"use client";

import { useEffect } from "react";

import { useJobCategoryStore } from "@/modules/job-categories/job-category.store";

interface JobCategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export default function JobCategorySelect({
  value,
  onChange,
  error,
}: JobCategorySelectProps) {
  const { activeCategories, loading, fetchActiveCategories } =
    useJobCategoryStore();

  useEffect(() => {
    fetchActiveCategories().catch(() => {});
  }, [fetchActiveCategories]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        Job Category <span className="text-red-500">*</span>
      </label>

      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={loading}
        className={`w-full rounded-lg border bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
          error ? "border-red-500" : "border-gray-300"
        }`}
      >
        <option value="">
          {loading ? "Loading categories..." : "Select a category"}
        </option>

        {activeCategories.map((category) => (
          <option key={category.id} value={category.slug}>
            {category.name}
          </option>
        ))}
      </select>

      {error && <p className="text-xs text-red-500">{error}</p>}

      {!loading && activeCategories.length === 0 && (
        <p className="text-xs text-amber-600">
          No active categories available. Please contact admin.
        </p>
      )}
    </div>
  );
}
