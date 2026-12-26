"use client";

import { useEffect } from "react";

import { useCVStore } from "../cv.store";

// ==========================================
// CV HOOK
// ==========================================

export function useCVs(autoFetch = true) {
  // ==========================================
  // STATE
  // ==========================================

  const cvs = useCVStore((state) => state.cvs);
  const selectedCV = useCVStore((state) => state.selectedCV);

  const loading = useCVStore((state) => state.loading);
  const submitting = useCVStore((state) => state.submitting);
  const actionLoading = useCVStore((state) => state.actionLoading);

  const error = useCVStore((state) => state.error);

  // ==========================================
  // ACTIONS
  // ==========================================

  const fetchCVs = useCVStore((state) => state.fetchCVs);
  const fetchCVById = useCVStore((state) => state.fetchCVById);

  const createCV = useCVStore((state) => state.createCV);
  const updateCV = useCVStore((state) => state.updateCV);
  const deleteCV = useCVStore((state) => state.deleteCV);

  const setSelectedCV = useCVStore((state) => state.setSelectedCV);

  const clearError = useCVStore((state) => state.clearError);

  // ==========================================
  // AUTO FETCH
  // ==========================================

  useEffect(() => {
    if (!autoFetch) return;

    void fetchCVs();
  }, [autoFetch, fetchCVs]);

  // ==========================================
  // RETURN
  // ==========================================

  return {
    cvs,
    selectedCV,

    loading,
    submitting,
    actionLoading,

    error,

    fetchCVs,
    fetchCVById,

    createCV,
    updateCV,
    deleteCV,

    setSelectedCV,
    clearError,
  };
}
