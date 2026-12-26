import { create } from "zustand";
import axios from "axios";
import jobCategoryApi from "./job-category.api";
import type {
  CreateJobCategoryPayload,
  JobCategory,
  UpdateJobCategoryPayload,
} from "./job-category.types";

interface JobCategoryState {
  categories: JobCategory[];
  activeCategories: JobCategory[];

  // Retained for components already consuming the original store.
  loading: boolean;
  submitting: boolean;
  error: string | null;

  adminLoading: boolean;
  activeLoading: boolean;
  adminLoaded: boolean;
  activeLoaded: boolean;
  adminError: string | null;
  activeError: string | null;

  fetchCategories: () => Promise<void>;
  fetchActiveCategories: () => Promise<void>;
  createCategory: (payload: CreateJobCategoryPayload) => Promise<JobCategory>;
  updateCategory: (
    id: string,
    payload: UpdateJobCategoryPayload,
  ) => Promise<JobCategory>;
  deleteCategory: (id: string) => Promise<JobCategory>;
  clearError: () => void;
}

let adminRequestId = 0;
let activeRequestId = 0;
let mutationLocked = false;

export function getCategoryErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message: unknown = error.response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

function sortCategories(items: JobCategory[]): JobCategory[] {
  return [...items].sort(
    (a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
      a.id.localeCompare(b.id),
  );
}

function upsertCategory(
  items: JobCategory[],
  updated: JobCategory,
): JobCategory[] {
  const previous = items.find((item) => item.id === updated.id);
  // Keep the public jobs count until the authoritative active list is fetched.
  const category = { ...previous, ...updated };
  return sortCategories([
    ...items.filter((item) => item.id !== updated.id),
    category,
  ]);
}

export const useJobCategoryStore = create<JobCategoryState>((set, get) => {
  async function mutate(
    operation: () => Promise<JobCategory>,
  ): Promise<JobCategory> {
    if (mutationLocked)
      throw new Error("Another category update is in progress.");
    mutationLocked = true;
    set({ submitting: true, adminError: null, error: null });
    try {
      const category = await operation();

      // Invalidate requests issued before the committed mutation.
      adminRequestId++;
      activeRequestId++;
      set((state) => ({
        categories: upsertCategory(state.categories, category),
        activeCategories: category.isActive
          ? upsertCategory(state.activeCategories, category)
          : state.activeCategories.filter((item) => item.id !== category.id),
        loading: false,
        adminLoading: false,
        activeLoading: false,
        adminError: null,
        error: null,
      }));

      // A failed public refresh must not turn a successful mutation into a failure.
      void get()
        .fetchActiveCategories()
        .catch(() => undefined);
      return category;
    } catch (error) {
      const message = getCategoryErrorMessage(error);
      set({ adminError: message, error: message });
      throw new Error(message);
    } finally {
      mutationLocked = false;
      set({ submitting: false });
    }
  }

  return {
    categories: [],
    activeCategories: [],
    loading: false,
    submitting: false,
    error: null,
    adminLoading: false,
    activeLoading: false,
    adminLoaded: false,
    activeLoaded: false,
    adminError: null,
    activeError: null,

    fetchCategories: async () => {
      const id = ++adminRequestId;
      set({ adminLoading: true, loading: true, adminError: null, error: null });
      try {
        const categories = sortCategories(
          await jobCategoryApi.getAllCategories(),
        );
        if (id !== adminRequestId) return;
        set((state) => ({
          categories,
          adminLoaded: true,
          adminLoading: false,
          loading: state.activeLoading,
          adminError: null,
        }));
      } catch (error) {
        if (id !== adminRequestId) return;
        const message = getCategoryErrorMessage(error);
        set((state) => ({
          adminLoading: false,
          loading: state.activeLoading,
          adminError: message,
          error: message,
        }));
        throw new Error(message);
      }
    },

    fetchActiveCategories: async () => {
      const id = ++activeRequestId;
      set({
        activeLoading: true,
        loading: true,
        activeError: null,
        error: null,
      });
      try {
        const activeCategories = sortCategories(
          await jobCategoryApi.getActiveCategories(),
        );
        if (id !== activeRequestId) return;
        set((state) => ({
          activeCategories,
          activeLoaded: true,
          activeLoading: false,
          loading: state.adminLoading,
          activeError: null,
        }));
      } catch (error) {
        if (id !== activeRequestId) return;
        const message = getCategoryErrorMessage(error);
        set((state) => ({
          activeLoading: false,
          loading: state.adminLoading,
          activeError: message,
          error: message,
        }));
        throw new Error(message);
      }
    },

    createCategory: (payload) =>
      mutate(() => jobCategoryApi.createCategory(payload)),
    updateCategory: (id, payload) =>
      mutate(() => jobCategoryApi.updateCategory(id, payload)),
    deleteCategory: (id) => mutate(() => jobCategoryApi.deleteCategory(id)),
    clearError: () => set({ error: null, adminError: null, activeError: null }),
  };
});

export default useJobCategoryStore;
