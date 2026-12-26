import { create } from "zustand";
import axios from "axios";

import { cvApi } from "./cv.api";

import type { CV, CreateCVPayload, UpdateCVPayload } from "./cv.types";

interface CVState {
  cvs: CV[];
  selectedCV: CV | null;

  loading: boolean;
  submitting: boolean;
  actionLoading: boolean;

  error: string | null;

  fetchCVs: () => Promise<void>;
  fetchCVById: (id: string) => Promise<CV | null>;

  createCV: (payload: CreateCVPayload) => Promise<CV | null>;
  updateCV: (id: string, payload: UpdateCVPayload) => Promise<CV | null>;

  deleteCV: (id: string) => Promise<boolean>;

  setSelectedCV: (cv: CV | null) => void;
  clearError: () => void;
}

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message || error.message || "Something went wrong."
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong.";
}

function sortCVs(cvs: CV[]): CV[] {
  return [...cvs].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}

export const useCVStore = create<CVState>((set, get) => ({
  cvs: [],
  selectedCV: null,

  loading: false,
  submitting: false,
  actionLoading: false,

  error: null,

  // ==========================================
  // FETCH ALL CVS
  // ==========================================

  fetchCVs: async () => {
    set({
      loading: true,
      error: null,
    });

    try {
      const cvs = await cvApi.getMyCVs();

      set({
        cvs: sortCVs(cvs),
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });
    }
  },

  // ==========================================
  // FETCH SINGLE CV
  // ==========================================

  fetchCVById: async (id) => {
    set({
      loading: true,
      error: null,
    });

    try {
      const cv = await cvApi.getCVById(id);

      set((state) => ({
        selectedCV: cv,
        cvs: state.cvs.some((item) => item.id === cv.id)
          ? sortCVs(state.cvs.map((item) => (item.id === cv.id ? cv : item)))
          : state.cvs,
        loading: false,
      }));

      return cv;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      return null;
    }
  },

  // ==========================================
  // CREATE CV
  // ==========================================

  createCV: async (payload) => {
    set({
      submitting: true,
      error: null,
    });

    try {
      const cv = await cvApi.createCV(payload);

      set((state) => ({
        cvs: sortCVs([cv, ...state.cvs.filter((item) => item.id !== cv.id)]),
        selectedCV: cv,
        submitting: false,
      }));

      return cv;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      return null;
    }
  },

  // ==========================================
  // UPDATE CV
  // ==========================================

  updateCV: async (id, payload) => {
    set({
      submitting: true,
      error: null,
    });

    try {
      const updatedCV = await cvApi.updateCV(id, payload);

      set((state) => ({
        cvs: sortCVs(state.cvs.map((cv) => (cv.id === id ? updatedCV : cv))),

        selectedCV: state.selectedCV?.id === id ? updatedCV : state.selectedCV,

        submitting: false,
      }));

      return updatedCV;
    } catch (error) {
      set({
        submitting: false,
        error: getErrorMessage(error),
      });

      return null;
    }
  },

  // ==========================================
  // DELETE CV
  // ==========================================

  deleteCV: async (id) => {
    set({
      actionLoading: true,
      error: null,
    });

    try {
      await cvApi.deleteCV(id);

      set((state) => ({
        cvs: state.cvs.filter((cv) => cv.id !== id),

        selectedCV: state.selectedCV?.id === id ? null : state.selectedCV,

        actionLoading: false,
      }));

      return true;
    } catch (error) {
      set({
        actionLoading: false,
        error: getErrorMessage(error),
      });

      return false;
    }
  },

  // ==========================================
  // SELECTED CV
  // ==========================================

  setSelectedCV: (cv) => {
    set({ selectedCV: cv });
  },

  // ==========================================
  // CLEAR ERROR
  // ==========================================

  clearError: () => {
    set({ error: null });
  },
}));
