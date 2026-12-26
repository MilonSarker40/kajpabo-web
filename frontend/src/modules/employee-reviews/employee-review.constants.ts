import type {
  RatingValue,
  RatingOption,
  RatingDistribution,
  RatingPercentages,
  EmployeeReviewFormData,
  EmployeeReviewFormErrors,
  EmployeeReviewModalState,
  EmployeeReviewQueryParams,
} from "./employee-review.types";

// ==========================================
// RATING CONSTANTS
// ==========================================

export const MIN_RATING = 1;

export const MAX_RATING = 5;

export const MAX_REVIEW_COMMENT_LENGTH = 1000;

// ==========================================
// RATING VALUES
// ==========================================

export const RATING_VALUES: RatingValue[] = [1, 2, 3, 4, 5];

// ==========================================
// RATING DISTRIBUTION ORDER
// ==========================================

export const RATING_DISTRIBUTION_ORDER: RatingValue[] = [5, 4, 3, 2, 1];

// ==========================================
// RATING OPTIONS
// ==========================================

export const RATING_OPTIONS: RatingOption[] = [
  {
    value: 1,
    label: "Poor",
    description: "The experience was very disappointing.",
  },
  {
    value: 2,
    label: "Fair",
    description: "The experience needs significant improvement.",
  },
  {
    value: 3,
    label: "Average",
    description: "The experience met basic expectations.",
  },
  {
    value: 4,
    label: "Good",
    description: "A positive and professional experience.",
  },
  {
    value: 5,
    label: "Excellent",
    description: "An outstanding professional experience.",
  },
];

// ==========================================
// RATING BADGE STYLES
// ==========================================

export const RATING_STYLES: Record<RatingValue, string> = {
  1: "border-red-200 bg-red-50 text-red-700",

  2: "border-orange-200 bg-orange-50 text-orange-700",

  3: "border-amber-200 bg-amber-50 text-amber-700",

  4: "border-blue-200 bg-blue-50 text-blue-700",

  5: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

// ==========================================
// RATING TEXT STYLES
// ==========================================

export const RATING_TEXT_STYLES: Record<RatingValue, string> = {
  1: "text-red-600",

  2: "text-orange-600",

  3: "text-amber-600",

  4: "text-blue-600",

  5: "text-emerald-600",
};

// ==========================================
// STAR STYLES
// ==========================================

export const STAR_STYLES = {
  FILLED: "fill-amber-400 text-amber-400",

  EMPTY: "fill-transparent text-slate-300",

  HALF: "fill-amber-400 text-amber-400",

  DISABLED: "cursor-not-allowed opacity-50",
} as const;

// ==========================================
// RATING DISTRIBUTION STYLES
// ==========================================

export const RATING_BAR_STYLES: Record<RatingValue, string> = {
  5: "bg-emerald-500",

  4: "bg-lime-500",

  3: "bg-amber-400",

  2: "bg-orange-500",

  1: "bg-red-500",
};

// ==========================================
// DEFAULT REVIEW FORM
// ==========================================

export const DEFAULT_REVIEW_FORM: EmployeeReviewFormData = {
  rating: 0,

  comment: "",
};

// ==========================================
// DEFAULT REVIEW MODAL STATE
// ==========================================

export const DEFAULT_REVIEW_MODAL_STATE: EmployeeReviewModalState = {
  isOpen: false,

  mode: "create",

  applicationId: null,

  employee: null,

  jobTitle: "",

  review: null,
};

// ==========================================
// REVIEW PAGINATION CONSTANTS
// ==========================================

export const DEFAULT_REVIEW_PAGE = 1;

export const DEFAULT_REVIEW_LIMIT = 10;

export const MAX_REVIEW_LIMIT = 50;

// ==========================================
// DEFAULT REVIEW QUERY
// ==========================================

export const DEFAULT_REVIEW_QUERY: EmployeeReviewQueryParams = {
  page: DEFAULT_REVIEW_PAGE,

  limit: DEFAULT_REVIEW_LIMIT,
};

// ==========================================
// EMPTY RATING DISTRIBUTION
// ==========================================

export const EMPTY_RATING_DISTRIBUTION: RatingDistribution = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

// ==========================================
// EMPTY RATING PERCENTAGES
// ==========================================

export const EMPTY_RATING_PERCENTAGES: RatingPercentages = {
  1: 0,
  2: 0,
  3: 0,
  4: 0,
  5: 0,
};

// ==========================================
// REVIEW MESSAGES
// ==========================================

export const REVIEW_MESSAGES = {
  CREATE_SUCCESS: "Employee review submitted successfully.",

  UPDATE_SUCCESS: "Employee review updated successfully.",

  CREATE_ERROR: "Unable to submit employee review.",

  UPDATE_ERROR: "Unable to update employee review.",

  FETCH_ERROR: "Unable to load employee reviews.",

  SUMMARY_ERROR: "Unable to load employee rating summary.",

  RATING_REQUIRED: "Please select a star rating.",

  INVALID_RATING: "Rating must be between 1 and 5.",

  COMMENT_TOO_LONG: `Review comment cannot exceed ${MAX_REVIEW_COMMENT_LENGTH} characters.`,

  ALREADY_REVIEWED: "You have already reviewed this application.",

  NO_REVIEWS: "No reviews yet.",

  NO_COMMENT: "No written feedback provided.",
} as const;

// ==========================================
// VALID RATING CHECK
// TYPE GUARD
// ==========================================

export function isValidRating(value: unknown): value is RatingValue {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_RATING &&
    value <= MAX_RATING
  );
}

// ==========================================
// GET RATING OPTION
// ==========================================

export function getRatingOption(rating: number): RatingOption | undefined {
  return RATING_OPTIONS.find((option) => option.value === rating);
}

// ==========================================
// GET RATING LABEL
// ==========================================

export function getRatingLabel(rating: number): string {
  if (rating === 0) {
    return "Select a rating";
  }

  return getRatingOption(rating)?.label ?? "Invalid rating";
}

// ==========================================
// GET RATING DESCRIPTION
// ==========================================

export function getRatingDescription(rating: number): string {
  return getRatingOption(rating)?.description ?? "";
}

// ==========================================
// GET AVERAGE RATING LABEL
// ==========================================

export function getAverageRatingLabel(rating: number): string {
  if (!Number.isFinite(rating) || rating < MIN_RATING || rating > MAX_RATING) {
    return "Not rated";
  }

  if (rating >= 4.5) {
    return "Excellent";
  }

  if (rating >= 3.5) {
    return "Good";
  }

  if (rating >= 2.5) {
    return "Average";
  }

  if (rating >= 1.5) {
    return "Fair";
  }

  return "Poor";
}

// ==========================================
// GET RATING STYLE
// ==========================================

export function getRatingStyle(rating: number): string {
  if (!isValidRating(rating)) {
    return "border-slate-200 bg-slate-50 text-slate-500";
  }

  return RATING_STYLES[rating];
}

// ==========================================
// GET RATING TEXT STYLE
// ==========================================

export function getRatingTextStyle(rating: number): string {
  if (!isValidRating(rating)) {
    return "text-slate-500";
  }

  return RATING_TEXT_STYLES[rating];
}

// ==========================================
// FORMAT AVERAGE RATING
// ==========================================

export function formatRating(rating: number | null | undefined): string {
  if (
    typeof rating !== "number" ||
    !Number.isFinite(rating) ||
    rating < 0 ||
    rating > MAX_RATING
  ) {
    return "0.0";
  }

  return rating.toFixed(1);
}

// ==========================================
// FORMAT REVIEW COUNT
// ==========================================

export function formatReviewCount(count: number): string {
  if (!Number.isSafeInteger(count) || count < 0) {
    return "0 reviews";
  }

  const formattedCount = new Intl.NumberFormat("en-BD").format(count);

  return `${formattedCount} ${count === 1 ? "review" : "reviews"}`;
}

// ==========================================
// FORMAT REVIEW DATE
// ==========================================

export function formatReviewDate(
  date: string | Date | null | undefined,
): string {
  if (!date) {
    return "Unknown date";
  }

  const parsedDate = date instanceof Date ? date : new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return new Intl.DateTimeFormat("en-BD", {
    day: "numeric",

    month: "short",

    year: "numeric",

    timeZone: "Asia/Dhaka",
  }).format(parsedDate);
}

// ==========================================
// NORMALIZE RATING PERCENTAGE
// ==========================================

export function normalizeRatingPercentage(percentage: number): number {
  if (!Number.isFinite(percentage)) {
    return 0;
  }

  return Math.min(100, Math.max(0, percentage));
}

// ==========================================
// FORMAT RATING PERCENTAGE
// ==========================================

export function formatRatingPercentage(percentage: number): string {
  const normalized = normalizeRatingPercentage(percentage);

  return `${Number(normalized.toFixed(1))}%`;
}

// ==========================================
// NORMALIZE REVIEW COMMENT
// ==========================================

export function normalizeReviewComment(comment: string): string | null {
  const normalized = comment.trim();

  return normalized || null;
}

// ==========================================
// VALIDATE REVIEW FORM
// ==========================================

export function validateReviewForm(
  form: EmployeeReviewFormData,
): EmployeeReviewFormErrors {
  const errors: EmployeeReviewFormErrors = {};

  // Validate rating.

  if (form.rating === 0) {
    errors.rating = REVIEW_MESSAGES.RATING_REQUIRED;
  } else if (!isValidRating(form.rating)) {
    errors.rating = REVIEW_MESSAGES.INVALID_RATING;
  }

  // Validate optional comment.

  if (form.comment.trim().length > MAX_REVIEW_COMMENT_LENGTH) {
    errors.comment = REVIEW_MESSAGES.COMMENT_TOO_LONG;
  }

  return errors;
}

// ==========================================
// CHECK REVIEW FORM VALIDITY
// ==========================================

export function isReviewFormValid(form: EmployeeReviewFormData): boolean {
  const errors = validateReviewForm(form);

  return Object.keys(errors).length === 0;
}

// ==========================================
// GET REVIEWER INITIALS
// ==========================================

export function getReviewerInitials(name: string | null | undefined): string {
  const normalized = name?.trim();

  if (!normalized) {
    return "U";
  }

  const initials = normalized
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toUpperCase() ?? "")
    .join("");

  return initials || "U";
}

// ==========================================
// CHECK WHETHER REVIEW WAS EDITED
// ==========================================

export function isReviewEdited(createdAt: string, updatedAt: string): boolean {
  const createdDate = new Date(createdAt).getTime();

  const updatedDate = new Date(updatedAt).getTime();

  if (Number.isNaN(createdDate) || Number.isNaN(updatedDate)) {
    return false;
  }

  return updatedDate > createdDate;
}
