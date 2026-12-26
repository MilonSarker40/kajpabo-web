"use client";

import { useId, useState } from "react";

import { Star } from "lucide-react";

import type { RatingValue } from "@/modules/employee-reviews/employee-review.types";

import {
  RATING_VALUES,
  MAX_RATING,
  STAR_STYLES,
  formatRating,
  getRatingLabel,
  getAverageRatingLabel,
  isValidRating,
} from "@/modules/employee-reviews/employee-review.constants";

// ==========================================
// TYPES
// ==========================================

export type StarRatingSize = "sm" | "md" | "lg" | "xl";

interface StarRatingProps {
  value: number;

  onChange?: (value: RatingValue) => void;

  readOnly?: boolean;

  disabled?: boolean;

  size?: StarRatingSize;

  showValue?: boolean;

  showLabel?: boolean;

  label?: string;

  name?: string;

  className?: string;
}

// ==========================================
// STAR SIZE CONFIGURATION
// ==========================================

const STAR_SIZES: Record<StarRatingSize, number> = {
  sm: 14,

  md: 20,

  lg: 28,

  xl: 36,
};

// ==========================================
// STAR GAP CONFIGURATION
// ==========================================

const STAR_GAPS: Record<StarRatingSize, string> = {
  sm: "gap-0.5",

  md: "gap-1",

  lg: "gap-1.5",

  xl: "gap-2",
};

// ==========================================
// RATING VALUE TEXT STYLES
// ==========================================

const VALUE_STYLES: Record<StarRatingSize, string> = {
  sm: "text-xs",

  md: "text-sm",

  lg: "text-base",

  xl: "text-lg",
};

// ==========================================
// NORMALIZE RATING
// ==========================================

function normalizeRating(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > MAX_RATING) {
    return 0;
  }

  return value;
}

// ==========================================
// GET STAR FILL
// ==========================================

function getStarFill(rating: number, star: RatingValue): number {
  return Math.min(1, Math.max(0, rating - (star - 1)));
}

// ==========================================
// STAR ICON PROPS
// ==========================================

interface RatingStarProps {
  fill: number;

  size: number;
}

// ==========================================
// SINGLE RATING STAR
// ==========================================

function RatingStar({ fill, size }: RatingStarProps) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex shrink-0"
      style={{
        width: size,
        height: size,
      }}
    >
      {/* EMPTY STAR */}

      <Star size={size} strokeWidth={1.8} className={STAR_STYLES.EMPTY} />

      {/* FULL / PARTIAL STAR */}

      {fill > 0 && (
        <span
          className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
          style={{
            width: `${fill * 100}%`,
          }}
        >
          <Star
            size={size}
            strokeWidth={1.8}
            className={`${STAR_STYLES.FILLED} max-w-none`}
          />
        </span>
      )}
    </span>
  );
}

// ==========================================
// MAIN STAR RATING COMPONENT
// ==========================================

export default function StarRating({
  value,

  onChange,

  readOnly = false,

  disabled = false,

  size = "md",

  showValue = false,

  showLabel = false,

  label = "Rating",

  name,

  className = "",
}: StarRatingProps) {
  // ========================================
  // STATE
  // ========================================

  const generatedId = useId();

  const [hoverRating, setHoverRating] = useState<RatingValue | null>(null);

  // ========================================
  // CONFIGURATION
  // ========================================

  const radioName = name ?? `star-rating-${generatedId}`;

  const normalizedValue = normalizeRating(value);

  const starSize = STAR_SIZES[size];

  const interactive = !readOnly && typeof onChange === "function";

  // ========================================
  // DISPLAY RATING
  // ========================================

  const selectedRating = interactive
    ? isValidRating(normalizedValue)
      ? normalizedValue
      : 0
    : normalizedValue;

  const displayRating =
    interactive && !disabled && hoverRating !== null
      ? hoverRating
      : selectedRating;

  // ========================================
  // VISUAL STAR RATING
  // ========================================

  // Read-only rating is rounded to the nearest
  // half star for visual representation.
  //
  // Example: 4.7 displays 4.5 stars,
  // but the numerical value remains 4.7.

  const visualRating = interactive
    ? displayRating
    : Math.round(displayRating * 2) / 2;

  // ========================================
  // RATING LABEL
  // ========================================

  const ratingLabel = interactive
    ? getRatingLabel(displayRating)
    : getAverageRatingLabel(displayRating);

  // ========================================
  // HANDLE RATING CHANGE
  // ========================================

  const handleRatingChange = (rating: RatingValue) => {
    if (!interactive || disabled || !isValidRating(rating)) {
      return;
    }

    onChange?.(rating);
  };

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      {/* ==================================
          INTERACTIVE STAR RATING
      ================================== */}

      {interactive ? (
        <div
          role="radiogroup"
          aria-label={label}
          aria-disabled={disabled}
          onMouseLeave={() => setHoverRating(null)}
          className={`inline-flex items-center ${STAR_GAPS[size]}`}
        >
          {RATING_VALUES.map((star) => {
            const inputId = `${generatedId}-star-${star}`;

            const fill = getStarFill(visualRating, star);

            const starLabel = getRatingLabel(star);

            return (
              <label
                key={star}
                htmlFor={inputId}
                title={`${star} ${
                  star === 1 ? "star" : "stars"
                } - ${starLabel}`}
                onMouseEnter={() => {
                  if (!disabled) {
                    setHoverRating(star);
                  }
                }}
                className={`inline-flex rounded-md ${
                  disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                }`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={radioName}
                  value={star}
                  checked={selectedRating === star}
                  disabled={disabled}
                  onChange={() => handleRatingChange(star)}
                  aria-label={`${star} ${
                    star === 1 ? "star" : "stars"
                  }, ${starLabel}`}
                  className="peer sr-only"
                />

                <span
                  className={`inline-flex items-center justify-center rounded-md p-1 outline-none transition duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-amber-500 peer-focus-visible:ring-offset-2 ${
                    disabled ? "" : "hover:scale-110 active:scale-95"
                  }`}
                >
                  <RatingStar fill={fill} size={starSize} />
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        /* ==================================
           READ-ONLY STAR RATING
        ================================== */

        <div
          role="img"
          aria-label={
            normalizedValue > 0
              ? `${formatRating(normalizedValue)} out of ${MAX_RATING} stars`
              : "Not rated"
          }
          className={`inline-flex items-center ${STAR_GAPS[size]}`}
        >
          {RATING_VALUES.map((star) => (
            <RatingStar
              key={star}
              size={starSize}
              fill={getStarFill(visualRating, star)}
            />
          ))}
        </div>
      )}

      {/* ==================================
          NUMERICAL RATING
      ================================== */}

      {showValue && (
        <span
          aria-hidden={!interactive ? true : undefined}
          className={`font-semibold tabular-nums text-slate-800 ${VALUE_STYLES[size]}`}
        >
          {interactive
            ? `${displayRating}/${MAX_RATING}`
            : formatRating(normalizedValue)}
        </span>
      )}

      {/* ==================================
          RATING LABEL
      ================================== */}

      {showLabel && (
        <span
          aria-live={interactive ? "polite" : undefined}
          className={`font-medium ${
            displayRating > 0 ? "text-amber-600" : "text-slate-400"
          } ${VALUE_STYLES[size]}`}
        >
          {ratingLabel}
        </span>
      )}
    </div>
  );
}
