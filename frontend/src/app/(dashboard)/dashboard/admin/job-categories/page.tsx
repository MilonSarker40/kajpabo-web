"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CircleOff,
  FolderOpen,
  Layers3,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/modules/auth/auth.store";
import {
  getCategoryErrorMessage,
  useJobCategoryStore,
} from "@/modules/job-categories/job-category.store";
import {
  MAX_CATEGORY_NAME_LENGTH,
  MIN_CATEGORY_NAME_LENGTH,
  type JobCategory,
} from "@/modules/job-categories/job-category.types";

type Filter = "ALL" | "ACTIVE" | "INACTIVE";
type CategoryDialog =
  | { kind: "create" }
  | { kind: "edit"; category: JobCategory }
  | { kind: "status"; category: JobCategory };

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(date);
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
    >
      <span
        className={`size-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-slate-400"}`}
        aria-hidden="true"
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50";

function CategoryWorkspace() {
  const categories = useJobCategoryStore((state) => state.categories);
  const adminLoaded = useJobCategoryStore((state) => state.adminLoaded);
  const adminLoading = useJobCategoryStore((state) => state.adminLoading);
  const adminError = useJobCategoryStore((state) => state.adminError);
  const submitting = useJobCategoryStore((state) => state.submitting);
  const fetchCategories = useJobCategoryStore((state) => state.fetchCategories);
  const createCategory = useJobCategoryStore((state) => state.createCategory);
  const updateCategory = useJobCategoryStore((state) => state.updateCategory);
  const deleteCategory = useJobCategoryStore((state) => state.deleteCategory);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [dialog, setDialog] = useState<CategoryDialog | null>(null);
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const operationLock = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameId = useId();
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();

  useEffect(() => {
    void fetchCategories().catch(() => undefined);
  }, [fetchCategories]);

  useEffect(() => {
    const element = dialogRef.current;
    if (!element) return;
    if (dialog && !element.open) element.showModal();
    if (!dialog && element.open) element.close();
  }, [dialog]);

  const total = categories.length;
  const activeCount = categories.filter((category) => category.isActive).length;
  const inactiveCount = total - activeCount;
  const query = search.trim().toLowerCase();
  const filtered = query.length > 0 || filter !== "ALL";
  const initialLoading = !adminLoaded && !adminError;
  const busy = submitting || adminLoading || initialLoading;

  const visibleCategories = categories.filter((category) => {
    const matchesStatus =
      filter === "ALL" ||
      (filter === "ACTIVE" ? category.isActive : !category.isActive);
    return (
      matchesStatus &&
      (!query ||
        category.name.toLowerCase().includes(query) ||
        category.slug.toLowerCase().includes(query))
    );
  });

  function openDialog(next: CategoryDialog) {
    if (busy || operationLock.current) return;
    setName(next.kind === "edit" ? next.category.name : "");
    setFormError("");
    setDialog(next);
  }

  function closeDialog() {
    if (operationLock.current || submitting) return;
    setDialog(null);
    setFormError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dialog || operationLock.current || submitting) return;

    const current = dialog;
    const trimmed = name.trim();
    if (current.kind !== "status") {
      if (
        trimmed.length < MIN_CATEGORY_NAME_LENGTH ||
        trimmed.length > MAX_CATEGORY_NAME_LENGTH
      ) {
        setFormError(
          `Category name must contain ${MIN_CATEGORY_NAME_LENGTH}–${MAX_CATEGORY_NAME_LENGTH} characters.`,
        );
        return;
      }
      const editingId =
        current.kind === "edit" ? current.category.id : undefined;
      if (
        categories.some(
          (category) =>
            category.id !== editingId &&
            category.name.trim().toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        setFormError(
          "A category with this name already exists. Edit or activate the existing category.",
        );
        return;
      }
      // Avoid unnecessary updates (and unnecessary slug regeneration).
      if (current.kind === "edit" && trimmed === current.category.name) {
        closeDialog();
        return;
      }
    }

    operationLock.current = true;
    setFormError("");
    setActionId(current.kind === "create" ? "create" : current.category.id);

    try {
      if (current.kind === "create") {
        await createCategory({ name: trimmed });
        toast.success("Category created successfully.");
      } else if (current.kind === "edit") {
        await updateCategory(current.category.id, { name: trimmed });
        toast.success("Category updated successfully.");
      } else if (current.category.isActive) {
        await deleteCategory(current.category.id);
        toast.success("Category deactivated.");
      } else {
        await updateCategory(current.category.id, { isActive: true });
        toast.success("Category activated.");
      }
      setDialog(null);
      setName("");
    } catch (error) {
      setFormError(getCategoryErrorMessage(error));
    } finally {
      operationLock.current = false;
      setActionId(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setFilter("ALL");
  }

  const isStatus = dialog?.kind === "status";
  const deactivating = dialog?.kind === "status" && dialog.category.isActive;
  const dialogTitle =
    dialog?.kind === "create"
      ? "Create category"
      : dialog?.kind === "edit"
        ? "Edit category"
        : deactivating
          ? "Deactivate category?"
          : "Activate category?";
  const filters: Array<{ value: Filter; label: string }> = [
    { value: "ALL", label: "All categories" },
    { value: "ACTIVE", label: "Active" },
    { value: "INACTIVE", label: "Inactive" },
  ];

  return (
    <main className="mx-auto w-full min-w-0 space-y-6 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Job Categories
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            Manage the categories job seekers and employers use to discover
            opportunities.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || !adminLoaded}
          onClick={() => openDialog({ kind: "create" })}
          className={primaryButton}
        >
          <Plus size={18} aria-hidden="true" /> New category
        </button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Total categories",
            value: total,
            icon: Layers3,
            style: "bg-indigo-50 text-indigo-600",
          },
          {
            label: "Active categories",
            value: activeCount,
            icon: CheckCircle2,
            style: "bg-emerald-50 text-emerald-600",
          },
          {
            label: "Inactive categories",
            value: inactiveCount,
            icon: CircleOff,
            style: "bg-slate-100 text-slate-600",
          },
        ].map(({ label, value, icon: Icon, style }) => (
          <section
            key={label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <span
                className={`grid size-11 shrink-0 place-items-center rounded-xl ${style}`}
              >
                <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums tracking-tight text-slate-900">
                  {adminLoaded ? value : "—"}
                </p>
              </div>
            </div>
          </section>
        ))}
      </div>

      {adminError && !dialog && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4"
        >
          <p className="flex min-w-0 flex-1 items-start gap-2 text-sm leading-6 text-red-700">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
            {adminError}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void fetchCategories().catch(() => undefined)}
            className={secondaryButton}
          >
            Try again
          </button>
        </div>
      )}

      <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="space-y-4 border-b border-slate-200 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">
              Category directory
            </h2>
            <button
              type="button"
              disabled={adminLoading || submitting}
              onClick={() => void fetchCategories().catch(() => undefined)}
              className={secondaryButton}
            >
              <RefreshCw
                size={16}
                className={adminLoading ? "animate-spin" : ""}
                aria-hidden="true"
              />{" "}
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label="Filter by status"
              className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1"
            >
              {filters.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${filter === item.value ? "bg-white text-indigo-700 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="relative min-w-[180px] flex-1 sm:max-w-sm">
              <Search
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search categories by name or slug"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search categories…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 [&::-webkit-search-cancel-button]:appearance-none"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {initialLoading || (adminLoading && !adminLoaded) ? (
          <div
            role="status"
            aria-label="Loading categories"
            className="divide-y divide-slate-100"
          >
            {[0, 1, 2, 3].map((index) => (
              <div
                key={index}
                className="flex animate-pulse items-center gap-4 p-5"
              >
                <div className="size-10 rounded-xl bg-slate-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-1/2 rounded bg-slate-100" />
                  <div className="h-3 w-1/3 rounded bg-slate-100" />
                </div>
                <div className="hidden h-8 w-24 rounded-lg bg-slate-100 sm:block" />
              </div>
            ))}
          </div>
        ) : !adminLoaded && adminError ? (
          <div className="p-10 text-center text-sm text-slate-500">
            The category directory could not be loaded. Use Refresh to try
            again.
          </div>
        ) : visibleCategories.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center p-6 text-center">
            <div className="grid size-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
              {filtered ? (
                <SearchX size={27} aria-hidden="true" />
              ) : (
                <FolderOpen size={27} aria-hidden="true" />
              )}
            </div>
            <h3 className="mt-4 font-bold text-slate-900">
              {filtered ? "No matching categories" : "No categories yet"}
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {filtered
                ? "Try another search or status."
                : "Create your first category to organize job listings."}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={
                filtered ? resetFilters : () => openDialog({ kind: "create" })
              }
              className={`mt-4 ${filtered ? secondaryButton : primaryButton}`}
            >
              {filtered ? "Clear filters" : "Create category"}
            </button>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_110px_180px] items-center gap-4 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-500 lg:grid">
              <span>Category</span>
              <span>Slug</span>
              <span>Status</span>
              <span className="text-right">Actions</span>
            </div>
            <ul
              aria-label="Job categories"
              className="divide-y divide-slate-100"
            >
              {visibleCategories.map((category) => (
                <li
                  key={category.id}
                  className="grid min-w-0 items-center gap-3 p-4 transition hover:bg-slate-50/60 sm:p-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_110px_180px] lg:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                      <FolderOpen
                        size={19}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    </span>
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">
                        {category.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Updated {formatDate(category.updatedAt)}
                      </p>
                    </div>
                    <div className="ml-auto lg:hidden">
                      <StatusBadge active={category.isActive} />
                    </div>
                  </div>
                  <p className="min-w-0 break-all text-xs text-slate-500">
                    <span className="mr-1 font-medium lg:hidden">Slug:</span>
                    {category.slug}
                  </p>
                  <div className="hidden lg:block">
                    <StatusBadge active={category.isActive} />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openDialog({ kind: "edit", category })}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-45"
                      aria-label={`Edit ${category.name}`}
                    >
                      <Pencil size={14} aria-hidden="true" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => openDialog({ kind: "status", category })}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-45 ${category.isActive ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}
                      aria-label={`${category.isActive ? "Deactivate" : "Activate"} ${category.name}`}
                    >
                      {submitting && actionId === category.id ? (
                        <Loader2
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : category.isActive ? (
                        <CircleOff size={14} aria-hidden="true" />
                      ) : (
                        <CheckCircle2 size={14} aria-hidden="true" />
                      )}
                      {category.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        {adminLoaded && (
          <div
            role="status"
            className="border-t border-slate-100 px-5 py-3 text-xs tabular-nums text-slate-500"
          >
            Showing {visibleCategories.length} of {total} categories
          </div>
        )}
      </section>

      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        aria-describedby={dialogDescriptionId}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClose={() => {
          if (!operationLock.current) setDialog(null);
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-slate-950/40"
      >
        <form onSubmit={(event) => void handleSubmit(event)} className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div
              className={`grid size-12 place-items-center rounded-xl ${deactivating ? "bg-amber-50 text-amber-700" : "bg-indigo-50 text-indigo-600"}`}
            >
              {isStatus ? (
                deactivating ? (
                  <CircleOff size={23} aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={23} aria-hidden="true" />
                )
              ) : dialog?.kind === "edit" ? (
                <Pencil size={23} aria-hidden="true" />
              ) : (
                <Plus size={24} aria-hidden="true" />
              )}
            </div>
            <button
              type="button"
              aria-label="Close dialog"
              disabled={submitting}
              onClick={closeDialog}
              className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>
          <h2
            id={dialogTitleId}
            className="mt-4 text-xl font-bold tracking-tight text-slate-900"
          >
            {dialogTitle}
          </h2>
          <p
            id={dialogDescriptionId}
            className="mt-2 break-words text-sm leading-6 text-slate-500 [overflow-wrap:anywhere]"
          >
            {dialog?.kind === "status" ? (
              deactivating ? (
                <>
                  Deactivate{" "}
                  <strong className="text-slate-700">
                    {dialog.category.name}
                  </strong>
                  ? It will be removed from active category selection. The
                  category record and existing jobs are retained.
                </>
              ) : (
                <>
                  Make{" "}
                  <strong className="text-slate-700">
                    {dialog.category.name}
                  </strong>{" "}
                  available in active category selection again.
                </>
              )
            ) : dialog?.kind === "edit" ? (
              "Update the category name. Renaming may change its URL slug."
            ) : (
              "Add a new category for organizing job listings."
            )}
          </p>

          {!isStatus && (
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor={nameId}
                  className="text-sm font-semibold text-slate-700"
                >
                  Category name
                </label>
                <span className="text-xs tabular-nums text-slate-500">
                  {name.length}/{MAX_CATEGORY_NAME_LENGTH}
                </span>
              </div>
              <input
                id={nameId}
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFormError("");
                }}
                placeholder="e.g. Web Development"
                minLength={MIN_CATEGORY_NAME_LENGTH}
                maxLength={MAX_CATEGORY_NAME_LENGTH}
                required
                disabled={submitting}
                aria-invalid={Boolean(formError)}
                aria-describedby={formError ? `${nameId}-error` : undefined}
                className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 disabled:bg-slate-50"
              />
            </div>
          )}
          {formError && (
            <p
              id={`${nameId}-error`}
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700"
            >
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              {formError}
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={closeDialog}
              disabled={submitting}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                (!isStatus && name.trim().length < MIN_CATEGORY_NAME_LENGTH)
              }
              className={
                deactivating
                  ? "inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
                  : primaryButton
              }
            >
              {submitting && (
                <Loader2
                  size={16}
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {submitting
                ? "Saving…"
                : dialog?.kind === "create"
                  ? "Create category"
                  : dialog?.kind === "edit"
                    ? "Save changes"
                    : deactivating
                      ? "Deactivate"
                      : "Activate"}
            </button>
          </div>
        </form>
      </dialog>
    </main>
  );
}

export default function JobCategoriesPage() {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.isInitialized);
  const authenticated = useAuthStore((state) => state.isAuthenticated);

  if (!initialized)
    return (
      <div
        role="status"
        className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-500"
      >
        <Loader2
          className="size-5 animate-spin text-indigo-600"
          aria-hidden="true"
        />{" "}
        Loading…
      </div>
    );
  if (!authenticated || user?.role !== "ADMIN")
    return (
      <div
        role="alert"
        className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"
      >
        Administrator access is required.
      </div>
    );
  return <CategoryWorkspace key={user.id} />;
}
