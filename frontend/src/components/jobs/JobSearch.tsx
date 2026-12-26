"use client";

import { useId, useRef, type FormEvent } from "react";

import { Search, X, Loader2 } from "lucide-react";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobSearchProps {
  value: string;

  onChange: (value: string) => void;

  onSearch: () => void;

  onClear?: () => void;

  loading?: boolean;

  placeholder?: string;

  className?: string;
}

// ==========================================
// JOB SEARCH COMPONENT
// ==========================================

export default function JobSearch({
  value,
  onChange,
  onSearch,
  onClear,
  loading = false,
  placeholder = "Job title, keyword or company...",
  className = "",
}: JobSearchProps) {
  // ========================================
  // REFERENCES
  // ========================================

  const inputRef = useRef<HTMLInputElement>(null);

  const inputId = useId();

  // ========================================
  // DERIVED VALUES
  // ========================================

  const hasValue = value.length > 0;

  // ========================================
  // SEARCH SUBMIT
  // ========================================

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) {
      return;
    }

    // The parent component trims the keyword
    // and updates the URL search parameters.

    onSearch();
  }

  // ========================================
  // CLEAR SEARCH
  // ========================================

  function handleClear() {
    // Clear the controlled input.

    onChange("");

    // Clear the committed URL search filter
    // when the parent supplies this callback.

    onClear?.();

    // Return focus to the search input.

    inputRef.current?.focus();
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <form
      role="search"
      aria-label="Search available jobs"
      aria-busy={loading}
      onSubmit={handleSubmit}
      className={`
        flex w-full flex-col gap-3
        rounded-2xl border border-white/80
        bg-white p-2
        shadow-[0_12px_40px_rgba(15,23,42,0.15)]
        transition-shadow
        focus-within:shadow-[0_12px_45px_rgba(15,23,42,0.22)]
        sm:flex-row sm:items-center
        ${className}
      `}
    >
      {/* =====================================
          SEARCH INPUT CONTAINER
      ===================================== */}

      <div className="relative flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 sm:px-4">
        {/* SEARCH ICON */}

        <Search
          size={22}
          strokeWidth={1.8}
          aria-hidden="true"
          className="shrink-0 text-slate-400"
        />

        {/* ACCESSIBLE LABEL */}

        <label htmlFor={inputId} className="sr-only">
          Search jobs
        </label>

        {/* SEARCH INPUT */}

        <input
          ref={inputRef}
          id={inputId}
          name="q"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="
            h-12 min-w-0 w-full
            bg-transparent
            text-sm font-medium
            text-slate-800
            outline-none
            placeholder:font-normal
            placeholder:text-slate-400
            sm:h-14 sm:text-base
          "
        />

        {/* CLEAR SEARCH BUTTON */}

        {hasValue && (
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
            title="Clear search"
            className="
              flex size-8 shrink-0
              items-center justify-center
              rounded-full
              bg-slate-100
              text-slate-500
              transition-colors
              hover:bg-slate-200
              hover:text-slate-700
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-blue-500
            "
          >
            <X size={17} />
          </button>
        )}
      </div>

      {/* =====================================
          DESKTOP DIVIDER
      ===================================== */}

      <div
        aria-hidden="true"
        className="hidden h-9 w-px shrink-0 bg-slate-200 sm:block"
      />

      {/* =====================================
          SEARCH BUTTON
      ===================================== */}

      <button
        type="submit"
        disabled={loading}
        className="
          inline-flex h-12 w-full shrink-0
          items-center justify-center gap-2
          whitespace-nowrap rounded-xl
          bg-gradient-to-r
          from-blue-600 to-indigo-600
          px-6 text-sm font-semibold text-white
          shadow-sm
          transition-all duration-200
          hover:from-blue-700
          hover:to-indigo-700
          hover:shadow-md
          active:scale-[0.98]
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-blue-500
          focus-visible:ring-offset-2
          disabled:cursor-not-allowed
          disabled:opacity-60
          disabled:active:scale-100
          sm:h-14 sm:w-auto sm:px-7
        "
      >
        {loading ? (
          <>
            <Loader2 size={19} className="animate-spin" aria-hidden="true" />

            <span>Searching...</span>
          </>
        ) : (
          <>
            <Search size={19} strokeWidth={2} aria-hidden="true" />

            <span>Search Jobs</span>
          </>
        )}
      </button>
    </form>
  );
}
