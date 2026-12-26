import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";
import type {
  Resume,
  ResumeApiResponse,
  ResumeUploadPayload,
} from "./resume.types";

const FALLBACK_API_URL = "http://localhost:5000/api/v1";

function getBackendOrigin(): string {
  const base =
    apiClient.defaults.baseURL ||
    process.env.NEXT_PUBLIC_API_URL ||
    FALLBACK_API_URL;
  const origin =
    typeof window !== "undefined" ? window.location.origin : FALLBACK_API_URL;
  try {
    const url = new URL(base, origin);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return "";
    return url.origin;
  } catch {
    return "";
  }
}

/** Resolve backend upload paths without accepting unsafe URL protocols. */
export function getResumeFileUrl(fileUrl: string): string {
  const input = fileUrl?.trim();
  if (!input || input.startsWith("//") || input.includes("\\")) return "";
  try {
    const backend = getBackendOrigin();
    const url = /^[a-z][a-z\d+.-]*:/i.test(input)
      ? new URL(input)
      : backend
        ? new URL(input.startsWith("/") ? input : `/${input}`, backend)
        : null;
    if (
      !url ||
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}

function extractData<T>(response: { data: ResumeApiResponse<T> }): T {
  const result = response.data;
  if (!result || result.success !== true || result.data == null) {
    throw new Error(result?.message || "Invalid resume API response.");
  }
  return result.data;
}

export const resumeApi = {
  async getMyResumes(): Promise<Resume[]> {
    const response = await apiClient.get<ResumeApiResponse<Resume[]>>(
      API_ENDPOINTS.RESUMES.LIST,
    );
    const data = extractData(response);
    if (!Array.isArray(data))
      throw new Error("Invalid resume list returned by the server.");
    return data;
  },

  async uploadResume(payload: ResumeUploadPayload): Promise<Resume> {
    const formData = new FormData();
    formData.append("title", payload.title.trim());
    formData.append("resume", payload.file);
    if (payload.cvId) formData.append("cvId", payload.cvId);
    const response = await apiClient.post<ResumeApiResponse<Resume>>(
      API_ENDPOINTS.RESUMES.CREATE,
      formData,
    );
    return extractData(response);
  },

  async setDefaultResume(id: string): Promise<Resume> {
    const response = await apiClient.patch<ResumeApiResponse<Resume>>(
      API_ENDPOINTS.RESUMES.DEFAULT(id),
    );
    return extractData(response);
  },

  async deleteResume(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.RESUMES.DELETE(id));
  },
};
