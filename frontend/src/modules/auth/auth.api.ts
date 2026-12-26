import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  RegistrationResponse,
  RequestOtpPayload,
  VerifyOtpPayload,
} from "./auth.types";

// ==========================================
// API RESPONSE HANDLER
// ==========================================

interface ApiResponseBody<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

function getData<T>(responseData: unknown): T {
  if (
    typeof responseData === "object" &&
    responseData !== null &&
    "data" in responseData
  ) {
    const body = responseData as ApiResponseBody<T>;

    if (body.data !== undefined) {
      return body.data;
    }
  }

  return responseData as T;
}

// ==========================================
// REGISTER
// ==========================================

export async function registerApi(
  payload: RegisterPayload,
): Promise<RegistrationResponse> {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.REGISTER, payload);

  return getData<RegistrationResponse>(response.data);
}

// ==========================================
// LOGIN
// ==========================================

export async function loginApi(payload: LoginPayload): Promise<AuthResponse> {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, payload);

  // Backend sets HttpOnly cookies.
  // Frontend receives user information only.
  return getData<AuthResponse>(response.data);
}

// ==========================================
// REQUEST / RESEND OTP
// ==========================================

export async function requestOtpApi(
  payload: RequestOtpPayload,
): Promise<RegistrationResponse> {
  const response = await apiClient.post(
    API_ENDPOINTS.AUTH.REQUEST_OTP,
    payload,
  );

  return getData<RegistrationResponse>(response.data);
}

// ==========================================
// VERIFY OTP
// ==========================================

export async function verifyOtpApi(
  payload: VerifyOtpPayload,
): Promise<AuthResponse> {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.VERIFY_OTP, payload);

  // Backend sets authentication cookies.
  return getData<AuthResponse>(response.data);
}

// ==========================================
// LOGOUT
// ==========================================

export async function logoutApi(): Promise<{ message?: string }> {
  const response = await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT, {});

  return getData<{ message?: string }>(response.data);
}
