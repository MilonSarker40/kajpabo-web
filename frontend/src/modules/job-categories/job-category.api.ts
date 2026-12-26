import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";
import type {
  CreateJobCategoryPayload,
  JobCategory,
  JobCategoryApiResponse,
  UpdateJobCategoryPayload,
} from "./job-category.types";

function extractData<T>(response: { data: JobCategoryApiResponse<T> }): T {
  const result = response.data;
  if (!result || result.success !== true || result.data == null) {
    throw new Error(result?.message || "Invalid category API response.");
  }
  return result.data;
}

function extractList(response: {
  data: JobCategoryApiResponse<JobCategory[]>;
}): JobCategory[] {
  const result = extractData(response);
  if (!Array.isArray(result))
    throw new Error("Invalid category list received from the server.");
  return result;
}

export const jobCategoryApi = {
  async getActiveCategories(): Promise<JobCategory[]> {
    return extractList(
      await apiClient.get<JobCategoryApiResponse<JobCategory[]>>(
        API_ENDPOINTS.JOB_CATEGORIES.ACTIVE,
      ),
    );
  },

  async getAllCategories(): Promise<JobCategory[]> {
    return extractList(
      await apiClient.get<JobCategoryApiResponse<JobCategory[]>>(
        API_ENDPOINTS.JOB_CATEGORIES.LIST,
      ),
    );
  },

  async createCategory(
    payload: CreateJobCategoryPayload,
  ): Promise<JobCategory> {
    return extractData(
      await apiClient.post<JobCategoryApiResponse<JobCategory>>(
        API_ENDPOINTS.JOB_CATEGORIES.CREATE,
        { name: payload.name.trim() },
      ),
    );
  },

  async updateCategory(
    id: string,
    payload: UpdateJobCategoryPayload,
  ): Promise<JobCategory> {
    const body = {
      ...(payload.name !== undefined ? { name: payload.name.trim() } : {}),
      ...(payload.isActive !== undefined ? { isActive: payload.isActive } : {}),
    };
    return extractData(
      await apiClient.patch<JobCategoryApiResponse<JobCategory>>(
        API_ENDPOINTS.JOB_CATEGORIES.UPDATE(id),
        body,
      ),
    );
  },

  // The DELETE endpoint deactivates the category; it does not delete its database record.
  async deleteCategory(id: string): Promise<JobCategory> {
    return extractData(
      await apiClient.delete<JobCategoryApiResponse<JobCategory>>(
        API_ENDPOINTS.JOB_CATEGORIES.DELETE(id),
      ),
    );
  },
};

export default jobCategoryApi;
