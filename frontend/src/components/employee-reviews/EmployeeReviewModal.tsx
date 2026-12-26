"use client";

import { useEffect, useId, useRef, useState } from "react";

import type { FormEvent } from "react";

import {
  Star,
  X,
  Send,
  Save,
  Loader2,
  BriefcaseBusiness,
  AlertCircle,
  Info,
  CheckCircle2,
} from "lucide-react";

import { toast } from "sonner";

import StarRating from "./StarRating";

import {
  useEmployeeReviewStore,
  getEmployeeReviewErrorMessage,
} from "@/modules/employee-reviews/employee-review.store";

import {
  MAX_REVIEW_COMMENT_LENGTH,
  REVIEW_MESSAGES,
  getRatingDescription,
  getRatingLabel,
  getRatingTextStyle,
  getReviewerInitials,
  normalizeReviewComment,
  validateReviewForm,
  isValidRating,
} from "@/modules/employee-reviews/employee-review.constants";

import type {
  EmployeeReview,
  EmployeeReviewMode,
  EmployeeReviewFormData,
  EmployeeReviewFormErrors,
  ReviewEmployee,
  RatingValue,
} from "@/modules/employee-reviews/employee-review.types";

// ==========================================
// COMPONENT PROPS
// ==========================================

interface EmployeeReviewModalProps {
  isOpen: boolean;

  mode: EmployeeReviewMode;

  applicationId: string | null;

  employee: ReviewEmployee | null;

  jobTitle: string;

  review: EmployeeReview | null;

  onClose: () => void;

  onSuccess?: (review: EmployeeReview) => void;
}

// ==========================================
// MODAL CONTENT PROPS
// ==========================================

interface ReviewModalContentProps {
  mode: EmployeeReviewMode;

  applicationId: string;

  employee: ReviewEmployee;

  jobTitle: string;

  review: EmployeeReview | null;

  onClose: () => void;

  onSuccess?: (review: EmployeeReview) => void;
}

// ==========================================
// RESOLVE AVATAR URL
// ==========================================

function getAvatarUrl(avatarUrl: string | null): string {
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
// EMPLOYEE AVATAR
// ==========================================

function EmployeeAvatar({ employee }: { employee: ReviewEmployee }) {
  const [imageError, setImageError] = useState(false);

  const avatarUrl = getAvatarUrl(employee.avatarUrl);

  return (
    <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-indigo-100 bg-indigo-50">
      {avatarUrl && !imageError ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={employee.name}
          className="size-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : (
        <span className="text-xl font-bold text-indigo-600">
          {getReviewerInitials(employee.name)}
        </span>
      )}
    </div>
  );
}

// ==========================================
// INITIAL FORM DATA
// ==========================================

function createInitialForm(
  mode: EmployeeReviewMode,
  review: EmployeeReview | null,
): EmployeeReviewFormData {
  if (mode === "edit" && review) {
    return {
      rating: isValidRating(review.rating) ? review.rating : 0,

      comment: review.comment ?? "",
    };
  }

  return {
    rating: 0,

    comment: "",
  };
}

// ==========================================
// MODAL CONTENT
// ==========================================

function ReviewModalContent({
  mode,

  applicationId,

  employee,

  jobTitle,

  review,

  onClose,

  onSuccess,
}: ReviewModalContentProps) {
  // ========================================
  // REFS
  // ========================================

  const dialogRef = useRef<HTMLDialogElement>(null);

  const submittingRef = useRef(false);

  const titleId = useId();

  const descriptionId = useId();

  const commentId = useId();

  const commentErrorId = useId();

  // ========================================
  // ZUSTAND STORE
  // ========================================

  const createReview = useEmployeeReviewStore((state) => state.createReview);

  const updateReview = useEmployeeReviewStore((state) => state.updateReview);

  const submitting = useEmployeeReviewStore((state) => state.submitting);

  // ========================================
  // COMPONENT STATE
  // ========================================

  const [form, setForm] = useState<EmployeeReviewFormData>(() =>
    createInitialForm(mode, review),
  );

  const [errors, setErrors] = useState<EmployeeReviewFormErrors>({});

  // ========================================
  // MODE CONFIGURATION
  // ========================================

  const isEditMode = mode === "edit";

  const modalTitle = isEditMode
    ? "Edit Employee Review"
    : "Rate & Review Employee";

  const modalDescription = isEditMode
    ? "Update your previous rating and feedback."
    : "Share your feedback about this applicant.";

  const invalidReviewContext =
    isEditMode &&
    (!review ||
      review.applicationId !== applicationId ||
      review.application.employee.id !== employee.id);

  const ratingDescription = getRatingDescription(form.rating);

  const ratingLabel = getRatingLabel(form.rating);

  const commentLength = form.comment.length;

  // ========================================
  // OPEN NATIVE DIALOG
  // ========================================

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  // ========================================
  // BODY SCROLL LOCK
  // ========================================

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  // ========================================
  // HANDLE CLOSE
  // ========================================

  const handleClose = () => {
    if (submitting || submittingRef.current) {
      return;
    }

    onClose();
  };

  // ========================================
  // HANDLE RATING CHANGE
  // ========================================

  const handleRatingChange = (rating: RatingValue) => {
    setForm((previous) => ({
      ...previous,

      rating,
    }));

    setErrors((previous) => ({
      ...previous,

      rating: undefined,

      general: undefined,
    }));
  };

  // ========================================
  // HANDLE COMMENT CHANGE
  // ========================================

  const handleCommentChange = (comment: string) => {
    if (comment.length > MAX_REVIEW_COMMENT_LENGTH) {
      return;
    }

    setForm((previous) => ({
      ...previous,

      comment,
    }));

    setErrors((previous) => ({
      ...previous,

      comment: undefined,

      general: undefined,
    }));
  };

  // ========================================
  // HANDLE FORM RESET
  // ========================================

  const handleReset = () => {
    if (submitting || submittingRef.current) {
      return;
    }

    setForm(createInitialForm(mode, review));

    setErrors({});
  };

  // ========================================
  // HANDLE FORM SUBMISSION
  // ========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting || submittingRef.current) {
      return;
    }

    // Validate current form.

    const validationErrors = validateReviewForm(form);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      return;
    }

    // Validate application context.

    if (!applicationId) {
      setErrors({
        general: "Application information is missing.",
      });

      return;
    }

    // Validate edit context.

    if (invalidReviewContext) {
      setErrors({
        general: "Review information is unavailable. Please reopen the review.",
      });

      return;
    }

    // Narrow rating to RatingValue.

    if (!isValidRating(form.rating)) {
      setErrors({
        rating: REVIEW_MESSAGES.INVALID_RATING,
      });

      return;
    }

    const rating = form.rating;

    const comment = normalizeReviewComment(form.comment);

    setErrors({});

    submittingRef.current = true;

    let savedReview: EmployeeReview;

    // ======================================
    // SAVE REVIEW TO BACKEND
    // ======================================

    try {
      if (isEditMode && review) {
        savedReview = await updateReview(review.id, {
          rating,
          comment,
        });
      } else {
        savedReview = await createReview({
          applicationId,

          rating,

          comment,
        });
      }
    } catch (error) {
      const message = getEmployeeReviewErrorMessage(error);

      setErrors({
        general: message,
      });

      toast.error(message);

      return;
    } finally {
      submittingRef.current = false;
    }

    // ======================================
    // SUCCESS RESPONSE
    // ======================================

    toast.success(
      isEditMode
        ? REVIEW_MESSAGES.UPDATE_SUCCESS
        : REVIEW_MESSAGES.CREATE_SUCCESS,
    );

    onSuccess?.(savedReview);

    onClose();
  };

  // ========================================
  // SUBMIT BUTTON DISABLED STATE
  // ========================================

  const isSubmitDisabled =
    submitting ||
    invalidReviewContext ||
    !isValidRating(form.rating) ||
    commentLength > MAX_REVIEW_COMMENT_LENGTH;

  // ========================================
  // RENDER
  // ========================================

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      onCancel={(event) => {
        event.preventDefault();

        handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-2xl border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col">
        {/* ==================================
            MODAL HEADER
        ================================== */}

        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 py-5 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Star size={23} strokeWidth={2} />
            </div>

            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-lg font-bold text-slate-900 sm:text-xl"
              >
                {modalTitle}
              </h2>

              <p
                id={descriptionId}
                className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm"
              >
                {modalDescription}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close review modal"
            className="flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={21} />
          </button>
        </div>

        {/* ==================================
            MODAL BODY
        ================================== */}

        <div className="space-y-6 px-5 py-6 sm:px-6">
          {/* ================================
              EMPLOYEE INFORMATION
          ================================ */}

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-4">
              <EmployeeAvatar key={employee.id} employee={employee} />

              <div className="min-w-0 flex-1">
                <h3 className="break-words text-base font-bold text-slate-900">
                  {employee.name || "Employee"}
                </h3>

                {jobTitle && (
                  <p className="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                    <BriefcaseBusiness size={15} className="mt-0.5 shrink-0" />

                    <span className="break-words">{jobTitle}</span>
                  </p>
                )}

                <div className="mt-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={13} />
                    Accepted Application
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ================================
              INVALID REVIEW CONTEXT
          ================================ */}

          {invalidReviewContext && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" />

              <p className="text-sm text-red-700">
                Review information is unavailable. Please close and reopen this
                review.
              </p>
            </div>
          )}

          {/* ================================
              RATING SECTION
          ================================ */}

          <section>
            <div className="mb-3">
              <h3 className="text-sm font-bold text-slate-800">
                Your Rating
                <span className="ml-1 text-red-500">*</span>
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Select a rating from 1 to 5 stars.
              </p>
            </div>

            <div
              className={`rounded-2xl border p-4 text-center sm:p-5 ${
                errors.rating
                  ? "border-red-300 bg-red-50/30"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex justify-center">
                <StarRating
                  value={form.rating}
                  onChange={handleRatingChange}
                  disabled={submitting || invalidReviewContext}
                  size="xl"
                  label="Rate employee"
                  className="justify-center"
                />
              </div>

              <div className="mt-3 min-h-14">
                <p
                  className={`text-lg font-bold ${
                    form.rating > 0
                      ? getRatingTextStyle(form.rating)
                      : "text-slate-400"
                  }`}
                >
                  {ratingLabel}
                </p>

                {ratingDescription && (
                  <p className="mx-auto mt-1 max-w-xs text-xs leading-5 text-slate-500">
                    {ratingDescription}
                  </p>
                )}
              </div>
            </div>

            {errors.rating && (
              <p
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600"
              >
                <AlertCircle size={14} />

                {errors.rating}
              </p>
            )}
          </section>

          {/* ================================
              REVIEW COMMENT
          ================================ */}

          <section>
            <div className="mb-3">
              <label
                htmlFor={commentId}
                className="block text-sm font-bold text-slate-800"
              >
                Review Comment
                <span className="ml-1 font-normal text-slate-400">
                  (Optional)
                </span>
              </label>

              <p className="mt-1 text-xs leading-5 text-slate-500">
                Share constructive and professional feedback.
              </p>
            </div>

            <textarea
              id={commentId}
              value={form.comment}
              onChange={(event) => handleCommentChange(event.target.value)}
              disabled={submitting || invalidReviewContext}
              maxLength={MAX_REVIEW_COMMENT_LENGTH}
              rows={5}
              aria-invalid={Boolean(errors.comment)}
              aria-describedby={errors.comment ? commentErrorId : undefined}
              placeholder="Describe your experience with this applicant, including their communication, professional skills and responsiveness..."
              className={`w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 disabled:cursor-not-allowed disabled:bg-slate-50 ${
                errors.comment
                  ? "border-red-300 focus:border-red-500 focus:ring-4 focus:ring-red-50"
                  : "border-slate-200 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50"
              }`}
            />

            <div className="mt-2 flex items-start justify-between gap-3">
              <div className="flex-1">
                {errors.comment && (
                  <p
                    id={commentErrorId}
                    role="alert"
                    className="text-xs font-medium text-red-600"
                  >
                    {errors.comment}
                  </p>
                )}
              </div>

              <p
                className={`text-xs tabular-nums ${
                  commentLength >= MAX_REVIEW_COMMENT_LENGTH
                    ? "font-semibold text-amber-600"
                    : "text-slate-400"
                }`}
              >
                {commentLength}/{MAX_REVIEW_COMMENT_LENGTH}
              </p>
            </div>
          </section>

          {/* ================================
              PUBLIC REVIEW INFORMATION
          ================================ */}

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
            <Info className="mt-0.5 size-5 shrink-0 text-blue-600" />

            <div>
              <p className="text-sm font-semibold text-blue-900">
                Public Rating & Review
              </p>

              <p className="mt-1 text-xs leading-5 text-blue-700">
                Your rating, name, avatar and written feedback may appear on the
                employee&apos;s public profile. Please do not share sensitive or
                private information.
              </p>
            </div>
          </div>

          {/* ================================
              SUBMISSION ERROR
          ================================ */}

          {errors.general && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
            >
              <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" />

              <p className="break-words text-sm leading-6 text-red-700">
                {errors.general}
              </p>
            </div>
          )}
        </div>

        {/* ==================================
            MODAL FOOTER
        ================================== */}

        <div className="sticky bottom-0 z-10 border-t border-slate-100 bg-white px-5 py-4 sm:px-6">
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            {/* RESET BUTTON */}

            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reset
            </button>

            <div className="flex flex-1 flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {/* CANCEL BUTTON */}

              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              {/* SUBMIT BUTTON */}

              <button
                type="submit"
                disabled={isSubmitDisabled}
                aria-busy={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:ring-4 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : isEditMode ? (
                  <Save size={16} />
                ) : (
                  <Send size={16} />
                )}

                {submitting
                  ? isEditMode
                    ? "Saving..."
                    : "Submitting..."
                  : isEditMode
                    ? "Save Changes"
                    : "Submit Review"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </dialog>
  );
}

// ==========================================
// EMPLOYEE REVIEW MODAL
// ==========================================

export default function EmployeeReviewModal({
  isOpen,

  mode,

  applicationId,

  employee,

  jobTitle,

  review,

  onClose,

  onSuccess,
}: EmployeeReviewModalProps) {
  // Do not render a closed modal or a
  // modal without the required information.

  if (!isOpen || !applicationId || !employee) {
    return null;
  }

  return (
    <ReviewModalContent
      key={`${applicationId}-${mode}-${review?.id ?? "new"}`}
      mode={mode}
      applicationId={applicationId}
      employee={employee}
      jobTitle={jobTitle}
      review={review}
      onClose={onClose}
      onSuccess={onSuccess}
    />
  );
}
