import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import { normalizeHireRequest } from "./hire-request.constants";

import type {
  CreateHireRequestPayload,
  HireRequest,
  RawHireRequest,
  HireRequestActionResponse,
  RawHireRequestActionResponse,
  HireRequestDecision,
  RespondHireRequestPayload,
  HireRequestApiResponse,
} from "./hire-request.types";

// ==========================================
// HIRE REQUEST API
// ==========================================

export const hireRequestApi = {
  // ========================================
  // CLIENT: CREATE HIRE REQUEST
  // POST /hire-requests
  // ========================================

  async create(payload: CreateHireRequestPayload): Promise<HireRequest> {
    const response = await apiClient.post<
      HireRequestApiResponse<RawHireRequest>
    >(API_ENDPOINTS.HIRE_REQUESTS.CREATE, payload);

    return normalizeHireRequest(response.data.data);
  },

  // ========================================
  // CLIENT / EMPLOYEE: GET MY REQUESTS
  // GET /hire-requests/mine
  // ========================================

  async getMine(): Promise<HireRequest[]> {
    const response = await apiClient.get<
      HireRequestApiResponse<RawHireRequest[]>
    >(API_ENDPOINTS.HIRE_REQUESTS.MINE);

    return response.data.data.map(normalizeHireRequest);
  },

  // ========================================
  // EMPLOYEE: ACCEPT / REJECT REQUEST
  // PATCH /hire-requests/:id/respond
  // ========================================

  async respond(
    id: string,
    decision: HireRequestDecision,
  ): Promise<HireRequestActionResponse> {
    const payload: RespondHireRequestPayload = {
      decision,
    };

    const response = await apiClient.patch<
      HireRequestApiResponse<RawHireRequestActionResponse>
    >(API_ENDPOINTS.HIRE_REQUESTS.RESPOND(id), payload);

    const result = response.data.data;

    const request = normalizeHireRequest(result.request);

    const conversation = result.conversation ?? request.conversation ?? null;

    return {
      request: {
        ...request,
        conversation,
      },

      conversation,
    };
  },

  // ========================================
  // CLIENT: CANCEL HIRE REQUEST
  // PATCH /hire-requests/:id/cancel
  // ========================================

  async cancel(id: string): Promise<HireRequest> {
    const response = await apiClient.patch<
      HireRequestApiResponse<RawHireRequest>
    >(API_ENDPOINTS.HIRE_REQUESTS.CANCEL(id));

    return normalizeHireRequest(response.data.data);
  },
};

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default hireRequestApi;
