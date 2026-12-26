"use client";

import { useState } from "react";

import {
  BriefcaseBusiness,
  CalendarDays,
  MessageSquareText,
} from "lucide-react";

import StarRating from "./StarRating";

import type { PublicEmployeeReview } from "@/modules/employee-reviews/employee-review.types";

import {
  formatReviewDate,
  getRatingLabel,
  getRatingStyle,
  getReviewerInitials,
  isReviewEdited,
  isValidRating,
  REVIEW_MESSAGES,
} from "@/modules/employee-reviews/employee-review.constants";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface EmployeeReviewCardProps {
  review: PublicEmployeeReview;

  className?: string;
}

// ==========================================
// RESOLVE REVIEWER AVATAR URL
// ==========================================

function getAvatarUrl(avatarUrl?: string | null): string {
  if (!avatarUrl?.trim()) {
    return "";
  }

  try {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

    const backendOrigin = new URL(apiUrl).origin;

    const url = new URL(avatarUrl.trim(), backendOrigin);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "";
    }

    return url.href;
  } catch {
    return "";
  }
}

// ==========================================
// REVIEWER AVATAR PROPS
// ==========================================

interface ReviewerAvatarProps {
  name: string;

  avatarUrl: string | null;
}

// ==========================================
// REVIEWER AVATAR
// ==========================================

function ReviewerAvatar({ name, avatarUrl }: ReviewerAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const resolvedAvatarUrl = getAvatarUrl(avatarUrl);

  const canShowImage =
    Boolean(resolvedAvatarUrl) && failedUrl !== resolvedAvatarUrl;

  return (
    <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-indigo-100 bg-indigo-50 sm:size-14">
      {canShowImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={resolvedAvatarUrl}
          alt={`${name}'s avatar`}
          loading="lazy"
          className="size-full object-cover"
          onError={() => setFailedUrl(resolvedAvatarUrl)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="text-base font-bold text-indigo-600 sm:text-lg"
        >
          {getReviewerInitials(name)}
        </span>
      )}
    </div>
  );
}

// ==========================================
// EMPLOYEE REVIEW CARD
// ==========================================

export default function EmployeeReviewCard({
  review,

  className = "",
}: EmployeeReviewCardProps) {
  // ========================================
  // REVIEW INFORMATION
  // ========================================

  const reviewerName = review.reviewer?.name?.trim() || "Client";

  const reviewerAvatar = review.reviewer?.avatarUrl ?? null;

  const rating = isValidRating(review.rating) ? review.rating : 0;

  const ratingLabel = rating > 0 ? getRatingLabel(rating) : "Not rated";

  const ratingStyle = getRatingStyle(rating);

  const comment = review.comment?.trim() || "";

  const reviewDate = formatReviewDate(review.createdAt);

  const edited = isReviewEdited(review.createdAt, review.updatedAt);

  // ========================================
  // RENDER
  // ========================================

  return (
    <article
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:border-indigo-200 hover:shadow-md sm:p-6 ${className}`}
    >
      {/* ==================================
          REVIEW HEADER
      ================================== */}

      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* ================================
            REVIEWER INFORMATION
        ================================ */}

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ReviewerAvatar name={reviewerName} avatarUrl={reviewerAvatar} />

          <div className="min-w-0 flex-1">
            <h3 className="break-words text-sm font-bold text-slate-900 sm:text-base">
              {reviewerName}
            </h3>

            {/* REVIEW DATE */}

            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={13} className="shrink-0 text-slate-400" />

                <time dateTime={review.createdAt}>{reviewDate}</time>
              </span>

              {/* EDITED INDICATOR */}

              {edited && (
                <span
                  title={`Updated on ${formatReviewDate(review.updatedAt)}`}
                  className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500"
                >
                  Edited
                </span>
              )}
            </div>
          </div>
        </div>

        {/* ================================
            RATING BADGE
        ================================ */}

        <span
          className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${ratingStyle}`}
        >
          {ratingLabel}
        </span>
      </div>

      {/* ==================================
          STAR RATING
      ================================== */}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <StarRating value={rating} readOnly size="md" showValue />

        {rating > 0 && <span className="text-xs text-slate-400">out of 5</span>}
      </div>

      {/* ==================================
          REVIEW COMMENT
      ================================== */}

      {comment ? (
        <div className="mt-4">
          <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600 [overflow-wrap:anywhere]">
            {comment}
          </p>
        </div>
      ) : (
        /* ================================
           RATING ONLY
        ================================ */

        <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
          <MessageSquareText size={16} className="shrink-0" />

          <p className="italic">{REVIEW_MESSAGES.NO_COMMENT}</p>
        </div>
      )}

      {/* ==================================
          REVIEW FOOTER
      ================================== */}

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <BriefcaseBusiness size={15} className="shrink-0 text-slate-400" />

        <span
          title="Feedback submitted for an accepted job application"
          className="text-xs font-medium text-slate-500"
        >
          Accepted application feedback
        </span>
      </div>
    </article>
  );
}
