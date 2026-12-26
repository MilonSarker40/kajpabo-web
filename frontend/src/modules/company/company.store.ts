import { create } from "zustand";
import axios from "axios";

import companyApi from "./company.api";

import type { Company, CompanyPayload, CompanyState } from "./company.types";

type CompanyActions = {
  fetchCompanies: () => Promise<void>;
  fetchCompany: (id: string) => Promise<Company>;

  createCompany: (formData: FormData) => Promise<Company>;

  updateCompany: (
    id: string,
    payload: Partial<CompanyPayload>,
  ) => Promise<Company>;

  deleteCompany: (id: string) => Promise<void>;

  uploadLogo: (id: string, file: File) => Promise<Company>;
  deleteLogo: (id: string) => Promise<Company>;

  clearError: () => void;
  clearCompanies: () => void;
};

function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.message || error.message || "Something went wrong"
    );
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong";
}

function replaceCompany(companies: Company[], updated: Company): Company[] {
  return companies.map((company) =>
    company.id === updated.id ? updated : company,
  );
}

export const useCompanyStore = create<CompanyState & CompanyActions>((set) => ({
  companies: [],
  selectedCompany: null,

  loading: false,
  updating: false,
  uploadingLogo: false,
  deleting: false,

  error: null,

  // FETCH ALL COMPANIES
  fetchCompanies: async () => {
    set({ loading: true, error: null });

    try {
      const companies = await companyApi.getCompanies();

      set({
        companies,
        loading: false,
        error: null,
      });
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // FETCH SINGLE COMPANY
  fetchCompany: async (id) => {
    set({ loading: true, error: null, selectedCompany: null });

    try {
      const company = await companyApi.getCompany(id);

      set((state) => ({
        selectedCompany: company,
        companies: state.companies.some((item) => item.id === company.id)
          ? replaceCompany(state.companies, company)
          : [...state.companies, company],
        loading: false,
        error: null,
      }));

      return company;
    } catch (error) {
      set({
        loading: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // CREATE COMPANY
  createCompany: async (formData) => {
    set({ updating: true, error: null });

    try {
      const company = await companyApi.createCompany(formData);

      set((state) => ({
        companies: [company, ...state.companies],
        selectedCompany: company,
        updating: false,
        error: null,
      }));

      return company;
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // UPDATE COMPANY
  updateCompany: async (id, payload) => {
    set({ updating: true, error: null });

    try {
      const updatedCompany = await companyApi.updateCompany(id, payload);

      set((state) => ({
        companies: replaceCompany(state.companies, updatedCompany),
        selectedCompany: updatedCompany,
        updating: false,
        error: null,
      }));

      return updatedCompany;
    } catch (error) {
      set({
        updating: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // DELETE COMPANY
  deleteCompany: async (id) => {
    set({ deleting: true, error: null });

    try {
      await companyApi.deleteCompany(id);

      set((state) => ({
        companies: state.companies.filter((company) => company.id !== id),
        selectedCompany:
          state.selectedCompany?.id === id ? null : state.selectedCompany,
        deleting: false,
        error: null,
      }));
    } catch (error) {
      set({
        deleting: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // UPLOAD LOGO
  uploadLogo: async (id, file) => {
    set({ uploadingLogo: true, error: null });

    try {
      const updatedCompany = await companyApi.uploadCompanyLogo(id, file);

      set((state) => ({
        companies: replaceCompany(state.companies, updatedCompany),
        selectedCompany: updatedCompany,
        uploadingLogo: false,
        error: null,
      }));

      return updatedCompany;
    } catch (error) {
      set({
        uploadingLogo: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  // DELETE LOGO
  deleteLogo: async (id) => {
    set({ uploadingLogo: true, error: null });

    try {
      const updatedCompany = await companyApi.deleteCompanyLogo(id);

      set((state) => ({
        companies: replaceCompany(state.companies, updatedCompany),
        selectedCompany: updatedCompany,
        uploadingLogo: false,
        error: null,
      }));

      return updatedCompany;
    } catch (error) {
      set({
        uploadingLogo: false,
        error: getErrorMessage(error),
      });

      throw error;
    }
  },

  clearError: () => set({ error: null }),

  clearCompanies: () =>
    set({
      companies: [],
      selectedCompany: null,
      loading: false,
      updating: false,
      uploadingLogo: false,
      deleting: false,
      error: null,
    }),
}));

export default useCompanyStore;
