import axios from "axios";

import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import {
  normalizeSkillService,
  SKILL_LIMITS,
  SKILL_THUMBNAIL_ALLOWED_MIME_TYPES,
  SKILL_THUMBNAIL_ALLOWED_EXTENSIONS,
} from "./skill.constants";

import type {
  SkillService,
  RawSkillService,
  RawSkillListResponse,
  SkillApiResponse,
  SkillThumbnailResponse,
  CreateSkillPayload,
  CreateSkillDraftPayload,
  UpdateSkillPayload,
  SkillSearchParams,
  SkillListResponse,
} from "./skill.types";

// ==========================================
// API ERROR RESPONSE
// ==========================================

interface SkillApiErrorResponse {
  success?: boolean;
  message?: string;

  errors?: {
    field: string;
    message: string;
  }[];
}

// ==========================================
// API ERROR MESSAGE HELPER
// ==========================================

export function getSkillApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError<SkillApiErrorResponse>(error)) {
    const data = error.response?.data;

    // Return the first backend validation error.
    const validationMessage = data?.errors?.find(
      (item) => typeof item.message === "string" && item.message.trim(),
    )?.message;

    if (validationMessage) {
      return validationMessage;
    }

    // Return the backend error message.
    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }

    // Fallback for oversized upload responses.
    if (error.response?.status === 413) {
      return `Thumbnail image size must not exceed ${SKILL_LIMITS.thumbnailMaxSizeMB} MB.`;
    }

    // Network connection error.
    if (!error.response) {
      return "Unable to connect to the server. Please check your connection.";
    }

    return fallback;
  }

  // Handle local validation errors.
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

// ==========================================
// ASSET BASE URL
// ==========================================

function getAssetBaseUrl(): string {
  const baseURL = apiClient.defaults.baseURL?.trim();

  if (!baseURL) {
    return "";
  }

  try {
    const url = /^https?:\/\//i.test(baseURL)
      ? new URL(baseURL)
      : typeof window !== "undefined"
        ? new URL(baseURL, window.location.origin)
        : null;

    if (!url) {
      return "";
    }

    if (!["http:", "https:"].includes(url.protocol)) {
      return "";
    }

    if (url.username || url.password) {
      return "";
    }

    return url.origin;
  } catch {
    return "";
  }
}

// ==========================================
// RESOLVE ASSET URL
// ==========================================

function resolveAssetUrl(url?: string | null): string {
  const value = url?.trim();

  if (!value) {
    return "";
  }

  // Local previews created by
  // URL.createObjectURL.
  if (value.startsWith("blob:")) {
    return value;
  }

  // ========================================
  // ABSOLUTE HTTP / HTTPS URL
  // ========================================

  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);

      if (!["http:", "https:"].includes(parsed.protocol)) {
        return "";
      }

      if (parsed.username || parsed.password) {
        return "";
      }

      return parsed.href;
    } catch {
      return "";
    }
  }

  // ========================================
  // REJECT UNSUPPORTED URL FORMATS
  // ========================================

  if (
    /^[a-z][a-z\d+.-]*:/i.test(value) ||
    value.startsWith("//") ||
    value.includes("\\")
  ) {
    return "";
  }

  // ========================================
  // RELATIVE ASSET PATH
  // ========================================

  const assetPath = `/${value.replace(/^\/+/, "")}`;

  if (assetPath === "/") {
    return "";
  }

  return `${getAssetBaseUrl()}${assetPath}`;
}

// ==========================================
// THUMBNAIL FILE VALIDATION
// ==========================================

export function validateSkillThumbnail(file: File): void {
  // ========================================
  // EMPTY FILE
  // ========================================

  if (file.size === 0) {
    throw new Error(
      "The selected image is empty. Please choose another image.",
    );
  }

  // ========================================
  // FILE SIZE VALIDATION
  // ========================================

  if (file.size > SKILL_LIMITS.thumbnailMaxSizeBytes) {
    throw new Error(
      `Thumbnail image size must not exceed ${SKILL_LIMITS.thumbnailMaxSizeMB} MB.`,
    );
  }

  // ========================================
  // FILE EXTENSION VALIDATION
  // ========================================

  const dotIndex = file.name.lastIndexOf(".");

  const extension =
    dotIndex >= 0 ? file.name.slice(dotIndex).toLowerCase() : "";

  const isValidExtension = SKILL_THUMBNAIL_ALLOWED_EXTENSIONS.some(
    (allowed) => allowed === extension,
  );

  // ========================================
  // MIME TYPE VALIDATION
  // ========================================

  const mimeType = file.type.toLowerCase();

  const isValidMimeType = SKILL_THUMBNAIL_ALLOWED_MIME_TYPES.some(
    (allowed) => allowed === mimeType,
  );

  // ========================================
  // INVALID IMAGE FORMAT
  // ========================================

  if (!isValidExtension || !isValidMimeType) {
    throw new Error(
      "Invalid image format. Please upload a JPG, JPEG, PNG or WebP image.",
    );
  }
}

// ==========================================
// SKILL SERVICE API
// ==========================================

export const skillApi = {
  // ========================================
  // ASSET UTILITIES
  // ========================================

  getAssetBaseUrl,
  resolveAssetUrl,

  // ========================================
  // PUBLIC: APPROVED MARKETPLACE
  // ========================================

  async getSkills(params: SkillSearchParams = {}): Promise<SkillListResponse> {
    const response = await apiClient.get<
      SkillApiResponse<RawSkillListResponse>
    >(API_ENDPOINTS.SKILLS.LIST, {
      params,
    });

    const { items, pagination } = response.data.data;

    return {
      items: items.map(normalizeSkillService),
      pagination,
    };
  },

  // ========================================
  // PUBLIC: APPROVED SERVICE DETAILS
  // ========================================

  async getSkill(idOrSlug: string): Promise<SkillService> {
    const response = await apiClient.get<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.DETAILS(encodeURIComponent(idOrSlug)),
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: OWN SERVICES — ALL STATUSES
  // ========================================

  async getMySkills(): Promise<SkillService[]> {
    const response = await apiClient.get<SkillApiResponse<RawSkillService[]>>(
      API_ENDPOINTS.SKILLS.MINE,
    );

    return response.data.data.map(normalizeSkillService);
  },

  // ========================================
  // EMPLOYEE: THUMBNAIL UPLOAD
  // ========================================

  async uploadSkillThumbnail(file: File): Promise<string> {
    // Validate before making an API request.
    validateSkillThumbnail(file);

    const formData = new FormData();

    formData.append("thumbnail", file);

    try {
      const response = await apiClient.post<
        SkillApiResponse<SkillThumbnailResponse>
      >(API_ENDPOINTS.SKILLS.UPLOAD_THUMBNAIL, formData);

      const coverImageUrl = response.data.data.coverImageUrl;

      if (!coverImageUrl?.trim()) {
        throw new Error("The server did not return a thumbnail URL.");
      }

      // Keep the stored upload path relative.
      // Resolve the URL only when rendering.
      return coverImageUrl.trim();
    } catch (error) {
      throw new Error(
        getSkillApiErrorMessage(
          error,
          "Thumbnail upload failed. Please try again.",
        ),
      );
    }
  },

  // ========================================
  // EMPLOYEE: CREATE AND SUBMIT
  // ========================================

  async createSkill(payload: CreateSkillPayload): Promise<SkillService> {
    const response = await apiClient.post<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.CREATE,
      payload,
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: CREATE DRAFT
  // ========================================

  async createSkillDraft(
    payload: CreateSkillDraftPayload,
  ): Promise<SkillService> {
    const response = await apiClient.post<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.CREATE_DRAFT,
      payload,
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: SUBMIT / RESUBMIT
  // ========================================

  async submitSkill(id: string): Promise<SkillService> {
    const response = await apiClient.post<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.SUBMIT(encodeURIComponent(id)),
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: PAUSE SERVICE
  // ========================================

  async pauseSkill(id: string): Promise<SkillService> {
    const response = await apiClient.patch<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.PAUSE(encodeURIComponent(id)),
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: RESUME SERVICE
  // ========================================

  async resumeSkill(id: string): Promise<SkillService> {
    const response = await apiClient.patch<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.RESUME(encodeURIComponent(id)),
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: UPDATE OWN SERVICE
  // ========================================

  async updateSkill(
    id: string,
    payload: UpdateSkillPayload,
  ): Promise<SkillService> {
    const response = await apiClient.patch<SkillApiResponse<RawSkillService>>(
      API_ENDPOINTS.SKILLS.UPDATE(encodeURIComponent(id)),
      payload,
    );

    return normalizeSkillService(response.data.data);
  },

  // ========================================
  // EMPLOYEE: DELETE OWN SERVICE
  // ========================================

  async deleteSkill(id: string): Promise<void> {
    await apiClient.delete(API_ENDPOINTS.SKILLS.DELETE(encodeURIComponent(id)));
  },
};

export default skillApi;
