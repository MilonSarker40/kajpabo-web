import axios, { AxiosHeaders, type InternalAxiosRequestConfig } from "axios";

import API_ENDPOINTS from "./api-endpoints";

// ==========================================
// BASE URL
// ==========================================

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

// ==========================================
// AXIOS INSTANCE
// ==========================================

export const apiClient = axios.create({
  baseURL: BASE_URL,

  timeout: 20000,

  withCredentials: true,

  headers: {
    Accept: "application/json",
  },
});

// ==========================================
// RETRY CONFIG
// ==========================================

type RetryConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _authVersion?: number;
};

// ==========================================
// AUTH REQUEST VERSION
// ==========================================

let authVersion = 0;

// ==========================================
// REFRESH PROMISE
// ==========================================

let refreshPromise: Promise<void> | null = null;

// ==========================================
// AUTH ENDPOINTS
// ==========================================

const EXCLUDED_AUTH_ENDPOINTS = [
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.REGISTER,
  API_ENDPOINTS.AUTH.REQUEST_OTP,
  API_ENDPOINTS.AUTH.VERIFY_OTP,
  API_ENDPOINTS.AUTH.REFRESH,
  API_ENDPOINTS.AUTH.LOGOUT,
];

// ==========================================
// SESSION CHANGING ENDPOINTS
// ==========================================

const SESSION_CHANGING_ENDPOINTS = [
  API_ENDPOINTS.AUTH.LOGIN,
  API_ENDPOINTS.AUTH.VERIFY_OTP,
  API_ENDPOINTS.AUTH.LOGOUT,
];

// ==========================================
// NORMALIZE REQUEST PATH
// ==========================================

function normalizeRequestPath(url: string): string {
  try {
    const parsedUrl = new URL(url, `${BASE_URL}/`);

    return parsedUrl.pathname.replace(/\/+$/, "");
  } catch {
    return url.split(/[?#]/)[0].replace(/\/+$/, "");
  }
}

// ==========================================
// CHECK ENDPOINT
// ==========================================

function matchesEndpoint(requestUrl: string, endpoint: string): boolean {
  const requestPath = normalizeRequestPath(requestUrl);
  const endpointPath = normalizeRequestPath(endpoint);

  return requestPath === endpointPath || requestPath.endsWith(endpointPath);
}

// ==========================================
// CHECK AUTH ENDPOINT
// ==========================================

function isExcludedAuthEndpoint(url: string): boolean {
  return EXCLUDED_AUTH_ENDPOINTS.some((endpoint) =>
    matchesEndpoint(url, endpoint),
  );
}

// ==========================================
// CHECK SESSION CHANGING ENDPOINT
// ==========================================

function isSessionChangingEndpoint(url: string): boolean {
  return SESSION_CHANGING_ENDPOINTS.some((endpoint) =>
    matchesEndpoint(url, endpoint),
  );
}

// ==========================================
// CHECK SESSION HYDRATION REQUEST
// ==========================================

function isSessionCheckRequest(url: string): boolean {
  return (
    matchesEndpoint(url, API_ENDPOINTS.AUTH.SESSION) ||
    matchesEndpoint(url, API_ENDPOINTS.AUTH.ME)
  );
}

// ==========================================
// CHECK AUTHENTICATION ERROR
// ==========================================

function isAuthenticationError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) {
    return false;
  }

  const status = error.response?.status;

  return status === 401 || status === 403;
}

// ==========================================
// REFRESH ACCESS TOKEN
// ==========================================

async function refreshAccessToken(): Promise<void> {
  // Use the original Axios instance.
  // This prevents recursive refresh requests.

  await axios.post(
    `${BASE_URL}${API_ENDPOINTS.AUTH.REFRESH}`,
    {},
    {
      timeout: 20000,

      withCredentials: true,

      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    },
  );
}

// ==========================================
// GET SHARED REFRESH PROMISE
// ==========================================

function getRefreshPromise(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

// ==========================================
// AUTH EXPIRED EVENT
// ==========================================

function dispatchAuthExpired(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new CustomEvent("kajpabo:auth-expired"));
}

// ==========================================
// REQUEST INTERCEPTOR
// ==========================================

apiClient.interceptors.request.use(
  (config) => {
    const request = config as RetryConfig;

    request.withCredentials = true;

    request.headers = AxiosHeaders.from(request.headers);

    const requestUrl = request.url || "";

    // ========================================
    // TRACK SESSION CHANGES
    // ========================================

    if (!request._retry && isSessionChangingEndpoint(requestUrl)) {
      authVersion += 1;
    }

    if (request._authVersion === undefined) {
      request._authVersion = authVersion;
    }

    // ========================================
    // FORMDATA SUPPORT
    // ========================================

    const isFormData =
      typeof FormData !== "undefined" && request.data instanceof FormData;

    if (isFormData) {
      // Let the browser automatically set
      // multipart/form-data with its boundary.

      request.headers.delete("Content-Type");
    } else if (
      request.data !== undefined &&
      !request.headers.has("Content-Type")
    ) {
      request.headers.set("Content-Type", "application/json");
    }

    // ========================================
    // ACCEPT HEADER
    // ========================================

    request.headers.set("Accept", "application/json");

    return request;
  },

  (error) => Promise.reject(error),
);

// ==========================================
// RESPONSE INTERCEPTOR
// ==========================================

apiClient.interceptors.response.use(
  // ========================================
  // SUCCESS RESPONSE
  // ========================================

  (response) => response,

  // ========================================
  // ERROR RESPONSE
  // ========================================

  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetryConfig | undefined;

    const status = error.response?.status;

    // ======================================
    // HANDLE NON-AUTHENTICATION ERRORS
    // ======================================

    if (!originalRequest || status !== 401) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url || "";

    const isSessionCheck = isSessionCheckRequest(requestUrl);

    // ======================================
    // EXCLUDE AUTH ENDPOINTS
    // ======================================

    // Invalid login credentials, OTP errors,
    // register and logout must not trigger
    // automatic token refresh.

    if (isExcludedAuthEndpoint(requestUrl)) {
      return Promise.reject(error);
    }

    // ======================================
    // IGNORE OUTDATED AUTH REQUESTS
    // ======================================

    if (originalRequest._authVersion !== authVersion) {
      return Promise.reject(error);
    }

    // ======================================
    // PREVENT INFINITE REFRESH LOOP
    // ======================================

    if (originalRequest._retry) {
      if (!isSessionCheck) {
        dispatchAuthExpired();
      }

      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const requestAuthVersion = authVersion;

    // ======================================
    // REFRESH ACCESS TOKEN
    // ======================================

    try {
      // Multiple 401 requests share one
      // refresh token request.

      await getRefreshPromise();
    } catch (refreshError) {
      // ====================================
      // IGNORE PREVIOUS SESSION ERRORS
      // ====================================

      if (requestAuthVersion !== authVersion) {
        return Promise.reject(error);
      }

      // ====================================
      // INVALID / EXPIRED AUTHENTICATION
      // ====================================

      if (isAuthenticationError(refreshError)) {
        // A guest visiting the website is
        // not an exceptional situation.

        // Auth Store will handle /auth/me
        // without showing a guest error.

        if (!isSessionCheck) {
          dispatchAuthExpired();
        }

        return Promise.reject(error);
      }

      // ====================================
      // NETWORK OR SERVER ERROR
      // ====================================

      // Do not automatically expire a session
      // because of a temporary refresh failure.

      return Promise.reject(refreshError);
    }

    // ======================================
    // CHECK IF SESSION HAS CHANGED
    // ======================================

    if (requestAuthVersion !== authVersion) {
      return Promise.reject(error);
    }

    // ======================================
    // RETRY ORIGINAL REQUEST
    // ======================================

    // Browser automatically sends the
    // newly refreshed HttpOnly cookie.

    return apiClient(originalRequest);
  },
);

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default apiClient;
