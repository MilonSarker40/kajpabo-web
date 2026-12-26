"use client";

import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface JobPaginationProps {
  page: number;

  totalPages: number;

  onPageChange: (page: number) => void;

  loading?: boolean;

  className?: string;
}

// ==========================================
// PAGINATION ITEM TYPE
// ==========================================

type PaginationItem = number | "start-ellipsis" | "end-ellipsis";

// ==========================================
// GENERATE PAGINATION ITEMS
// ==========================================

function getPaginationItems(
  page: number,
  totalPages: number,
): PaginationItem[] {
  // ========================================
  // SMALL NUMBER OF PAGES
  // ========================================

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  // ========================================
  // CURRENT PAGE NEAR START
  // ========================================

  if (page <= 4) {
    return [1, 2, 3, 4, 5, "end-ellipsis", totalPages];
  }

  // ========================================
  // CURRENT PAGE NEAR END
  // ========================================

  if (page >= totalPages - 3) {
    return [
      1,
      "start-ellipsis",
      totalPages - 4,
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  // ========================================
  // CURRENT PAGE IN THE MIDDLE
  // ========================================

  return [
    1,
    "start-ellipsis",
    page - 1,
    page,
    page + 1,
    "end-ellipsis",
    totalPages,
  ];
}

// ==========================================
// COMMON BUTTON STYLE
// ==========================================

const BASE_BUTTON_STYLE = `
  inline-flex
  h-9 min-w-9
  shrink-0
  items-center justify-center
  rounded-lg border
  text-sm font-semibold
  transition-colors duration-200
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-blue-500
  focus-visible:ring-offset-2
  disabled:cursor-not-allowed
  disabled:opacity-40
  sm:h-10 sm:min-w-10
`;

const INACTIVE_BUTTON_STYLE = `
  border-slate-200
  bg-white
  text-slate-600
  hover:border-blue-200
  hover:bg-blue-50
  hover:text-blue-700
`;

const ACTIVE_BUTTON_STYLE = `
  border-blue-600
  bg-blue-600
  text-white
  shadow-sm
`;

// ==========================================
// JOB PAGINATION COMPONENT
// ==========================================

export default function JobPagination({
  page,
  totalPages,
  onPageChange,
  loading = false,
  className = "",
}: JobPaginationProps) {
  // ========================================
  // VALIDATE TOTAL PAGES
  // ========================================

  if (!Number.isSafeInteger(totalPages) || totalPages <= 1) {
    return null;
  }

  // ========================================
  // NORMALIZE CURRENT PAGE
  // ========================================

  const currentPage = Number.isSafeInteger(page)
    ? Math.min(Math.max(page, 1), totalPages)
    : 1;

  // ========================================
  // DERIVED VALUES
  // ========================================

  const isFirstPage = currentPage === 1;

  const isLastPage = currentPage === totalPages;

  const paginationItems = getPaginationItems(currentPage, totalPages);

  // ========================================
  // HANDLE PAGE CHANGE
  // ========================================

  function handlePageChange(nextPage: number) {
    if (
      loading ||
      !Number.isSafeInteger(nextPage) ||
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === currentPage
    ) {
      return;
    }

    onPageChange(nextPage);
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <nav
      aria-label="Job results pagination"
      aria-busy={loading}
      className={`
        flex flex-col items-center gap-3
        ${className}
      `}
    >
      {/* =====================================
          PAGINATION CONTROLS
      ===================================== */}

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {/* ===================================
            FIRST PAGE
        =================================== */}

        <button
          type="button"
          title="First page"
          aria-label="Go to first page"
          disabled={isFirstPage || loading}
          onClick={() => handlePageChange(1)}
          className={`
            ${BASE_BUTTON_STYLE}
            ${INACTIVE_BUTTON_STYLE}
          `}
        >
          <ChevronsLeft size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        {/* ===================================
            PREVIOUS PAGE
        =================================== */}

        <button
          type="button"
          title="Previous page"
          aria-label="Go to previous page"
          rel="prev"
          disabled={isFirstPage || loading}
          onClick={() => handlePageChange(currentPage - 1)}
          className={`
            ${BASE_BUTTON_STYLE}
            ${INACTIVE_BUTTON_STYLE}
          `}
        >
          <ChevronLeft size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        {/* ===================================
            DESKTOP PAGE NUMBERS
        =================================== */}

        <div className="hidden items-center gap-1.5 sm:flex">
          {paginationItems.map((item) => {
            // =================================
            // ELLIPSIS
            // =================================

            if (typeof item === "string") {
              return (
                <span
                  key={item}
                  aria-hidden="true"
                  className="flex h-10 w-7 shrink-0 items-center justify-center text-slate-400"
                >
                  <MoreHorizontal size={18} />
                </span>
              );
            }

            // =================================
            // ACTIVE PAGE
            // =================================

            const isActive = item === currentPage;

            // =================================
            // PAGE BUTTON
            // =================================

            return (
              <button
                key={item}
                type="button"
                disabled={loading}
                aria-current={isActive ? "page" : undefined}
                aria-label={
                  isActive ? `Page ${item}, current page` : `Go to page ${item}`
                }
                onClick={() => handlePageChange(item)}
                className={`
                  ${BASE_BUTTON_STYLE}
                  ${isActive ? ACTIVE_BUTTON_STYLE : INACTIVE_BUTTON_STYLE}
                  px-2.5
                `}
              >
                {item}
              </button>
            );
          })}
        </div>

        {/* ===================================
            MOBILE CURRENT PAGE
        =================================== */}

        <div className="flex h-9 min-w-16 items-center justify-center gap-1 rounded-lg border border-blue-100 bg-blue-50 px-3 text-sm sm:hidden">
          <span className="font-bold text-blue-700">{currentPage}</span>

          <span className="text-slate-400">/</span>

          <span className="font-medium text-slate-600">{totalPages}</span>
        </div>

        {/* ===================================
            NEXT PAGE
        =================================== */}

        <button
          type="button"
          title="Next page"
          aria-label="Go to next page"
          disabled={isLastPage || loading}
          onClick={() => handlePageChange(currentPage + 1)}
          className={`
            ${BASE_BUTTON_STYLE}
            ${INACTIVE_BUTTON_STYLE}
          `}
        >
          <ChevronRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        {/* ===================================
            LAST PAGE
        =================================== */}

        <button
          type="button"
          title="Last page"
          aria-label="Go to last page"
          disabled={isLastPage || loading}
          onClick={() => handlePageChange(totalPages)}
          className={`
            ${BASE_BUTTON_STYLE}
            ${INACTIVE_BUTTON_STYLE}
          `}
        >
          <ChevronsRight size={18} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>

      {/* =====================================
          CURRENT PAGE INFORMATION
      ===================================== */}

      <p
        aria-live="polite"
        aria-atomic="true"
        className="text-center text-xs text-slate-500"
      >
        Page{" "}
        <span className="font-semibold text-slate-800">
          {currentPage.toLocaleString("en-BD")}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-slate-800">
          {totalPages.toLocaleString("en-BD")}
        </span>
      </p>
    </nav>
  );
}
