import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type { Company, CompanyPayload } from "./company.types";

export const companyApi = {
  // GET ALL MY COMPANIES
  async getCompanies(): Promise<Company[]> {
    const response = await apiClient.get(API_ENDPOINTS.COMPANY.LIST);
    return response.data.data ?? [];
  },

  // GET SINGLE COMPANY
  async getCompany(id: string): Promise<Company> {
    const response = await apiClient.get(API_ENDPOINTS.COMPANY.DETAILS(id));

    return response.data.data;
  },

  // CREATE COMPANY
  async createCompany(formData: FormData): Promise<Company> {
    const response = await apiClient.post(
      API_ENDPOINTS.COMPANY.CREATE,
      formData,
    );

    return response.data.data;
  },

  // UPDATE COMPANY
  async updateCompany(
    id: string,
    payload: Partial<CompanyPayload>,
  ): Promise<Company> {
    const response = await apiClient.patch(
      API_ENDPOINTS.COMPANY.UPDATE(id),
      payload,
    );

    return response.data.data;
  },

  // DELETE COMPANY
  async deleteCompany(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.COMPANY.DELETE(id));
  },

  // UPLOAD / REPLACE LOGO
  async uploadCompanyLogo(id: string, file: File): Promise<Company> {
    if (!(file instanceof File)) {
      throw new Error("Please select a valid company logo.");
    }

    const formData = new FormData();
    formData.append("logo", file, file.name);

    const response = await apiClient.post(
      API_ENDPOINTS.COMPANY.UPLOAD_LOGO(id),
      formData,
    );

    return response.data.data;
  },

  // DELETE LOGO
  async deleteCompanyLogo(id: string): Promise<Company> {
    const response = await apiClient.delete(
      API_ENDPOINTS.COMPANY.DELETE_LOGO(id),
    );

    return response.data.data;
  },
};

export default companyApi;
