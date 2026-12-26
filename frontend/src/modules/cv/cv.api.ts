import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type { CV, CreateCVPayload, UpdateCVPayload } from "./cv.types";

interface CVApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

function extractData<T>(response: { data: CVApiResponse<T> }): T {
  const result = response.data;

  if (!result || result.success !== true || result.data === undefined) {
    throw new Error(result?.message || "Invalid server response.");
  }

  return result.data;
}

export const cvApi = {
  // ==========================================
  // GET ALL CVS
  // ==========================================

  async getMyCVs(): Promise<CV[]> {
    const response = await apiClient.get<CVApiResponse<CV[]>>(
      API_ENDPOINTS.CVS.LIST,
    );

    const data = extractData(response);

    if (!Array.isArray(data)) {
      throw new Error("Invalid CV list received from server.");
    }

    return data;
  },

  // ==========================================
  // CREATE CV
  // ==========================================

  async createCV(payload: CreateCVPayload): Promise<CV> {
    const response = await apiClient.post<CVApiResponse<CV>>(
      API_ENDPOINTS.CVS.CREATE,
      payload,
    );

    return extractData(response);
  },

  // ==========================================
  // GET CV DETAILS
  // ==========================================

  async getCVById(id: string): Promise<CV> {
    const response = await apiClient.get<CVApiResponse<CV>>(
      API_ENDPOINTS.CVS.DETAILS(id),
    );

    return extractData(response);
  },

  // ==========================================
  // UPDATE CV
  // ==========================================

  async updateCV(id: string, payload: UpdateCVPayload): Promise<CV> {
    const response = await apiClient.patch<CVApiResponse<CV>>(
      API_ENDPOINTS.CVS.UPDATE(id),
      payload,
    );

    return extractData(response);
  },

  // ==========================================
  // DELETE CV
  // ==========================================

  async deleteCV(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.CVS.DELETE(id));
  },
};
