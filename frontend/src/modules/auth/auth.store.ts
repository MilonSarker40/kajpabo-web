"use client";

import { create } from "zustand";
import { apiClient } from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";
import { disconnectSocket } from "@/lib/socket";
import {
  loginApi,
  logoutApi,
  registerApi,
  requestOtpApi,
  verifyOtpApi,
} from "./auth.api";
import { useEmployeeReviewStore } from "@/modules/employee-reviews/employee-review.store";
import { useNotificationStore } from "@/modules/notifications/notification.store";
import { useMessagingStore } from "@/modules/messaging/messaging.store";

import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  RequestOtpPayload,
  VerifyOtpPayload,
} from "./auth.types";

// ==========================================
// AUTH STATE INTERFACE
// ==========================================

interface AuthState {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isInitialized: boolean;

  // Session Actions
  hydrate: () => Promise<void>;

  // Authentication Actions
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<void>;
  verifyOtp: (payload: VerifyOtpPayload) => Promise<AuthUser>;
  requestOtp: (payload: RequestOtpPayload) => Promise<void>;
  logout: () => Promise<void>;
  // State Actions
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
}

// ==========================================
// CURRENT SESSION API RESPONSE
// ==========================================

interface CurrentUserResponse {
  success: boolean;
  message: string;
  data: {
    user: AuthUser | null;
  };
}

// ==========================================
// SESSION TRACKING
// ==========================================

let hydrationPromise: Promise<void> | null = null;
let sessionVersion = 0;

// ==========================================
// ERROR HANDLER
// ==========================================

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const apiError = error as {
      response?: {
        data?: {
          message?: string;
        };
      };
    };

    const message = apiError.response?.data?.message;

    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Something went wrong. Please try again.";
}

// ==========================================
// GET HTTP STATUS
// ==========================================

function getErrorStatus(error: unknown): number | undefined {
  if (typeof error === "object" && error !== null && "response" in error) {
    return (
      error as {
        response?: {
          status?: number;
        };
      }
    ).response?.status;
  }

  return undefined;
}

// ==========================================
// VALIDATE AUTH USER
// ==========================================

function isValidAuthUser(user: AuthUser | null | undefined): user is AuthUser {
  if (!user?.id) {
    return false;
  }

  return ["ADMIN", "CLIENT", "EMPLOYEE"].includes(user.role);
}

// ==========================================
// RESET USER-SPECIFIC STORES
// ==========================================

function resetUserStores(): void {
  // ========================================
  // DISCONNECT SOCKET
  // ========================================
  disconnectSocket();

  // ========================================
  // EMPLOYEE REVIEW STORE
  // ========================================
  useEmployeeReviewStore.getState().resetStore();

  // ========================================
  // NOTIFICATION STORE
  // ========================================
  useNotificationStore.getState().clearNotifications();

  // ========================================
  // MESSAGING STORE
  // ========================================
  useMessagingStore.getState().resetStore();
}

// ==========================================
// CHECK ACCOUNT CHANGE
// ==========================================

function hasAccountChanged(
  previousUser: AuthUser | null,
  nextUser: AuthUser | null,
): boolean {
  return (
    previousUser?.id !== nextUser?.id || previousUser?.role !== nextUser?.role
  );
}

// ==========================================
// SAVE AUTH SESSION
// ==========================================

function saveSession(user: AuthUser): void {
  const previousUser = useAuthStore.getState().user;

  // Invalidate previous session requests.

  sessionVersion += 1;

  // Disconnect the previous account's socket
  // and remove cached user-specific data.

  if (hasAccountChanged(previousUser, user)) {
    resetUserStores();
  }

  useAuthStore.setState({
    user,
    isAuthenticated: true,
    isLoading: false,
    isInitialized: true,
  });
}

// ==========================================
// CLEAR AUTH SESSION
// ==========================================

function clearSession(): void {
  // Prevent outdated requests from restoring
  // the previous authenticated session.
  sessionVersion += 1;
  // Disconnect socket and reset integrated stores.
  resetUserStores();
  // Clear authentication state.

  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: true,
  });
}

// ==========================================
// COMPLETE GUEST SESSION
// ==========================================

function completeGuestSession(): void {
  const state = useAuthStore.getState();
  // Clear private data if an authenticated
  // account previously existed.
  if (state.user || state.isAuthenticated) {
    clearSession();
    return;
  }

  // Guest users should not maintain a socket connection.
  disconnectSocket();
  // Preserve publicly available review information.
  sessionVersion += 1;

  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: true,
  });
}

// ==========================================
// ZUSTAND AUTH STORE
// ==========================================

export const useAuthStore = create<AuthState>((set) => ({
  // ========================================
  // INITIAL STATE
  // ========================================

  user: null,

  isAuthenticated: false,
  isLoading: false,
  isInitialized: false,

  // ========================================
  // HYDRATE AUTH SESSION
  // ========================================

  hydrate: async () => {
    if (typeof window === "undefined") {
      return;
    }

    // Prevent duplicate hydration requests.

    if (hydrationPromise) {
      return hydrationPromise;
    }

    const currentSessionVersion = sessionVersion;

    hydrationPromise = (async () => {
      set({
        isLoading: true,
        isInitialized: false,
      });

      try {
        // ==================================
        // CHECK CURRENT SESSION
        // ==================================

        // Guest:
        // 200 OK with user: null.
        //
        // Authenticated:
        // 200 OK with user information.
        //
        // Expired access tokens:
        // Handled by Axios refresh interceptor.

        const response = await apiClient.get<CurrentUserResponse>(
          API_ENDPOINTS.AUTH.SESSION,
        );

        // ==================================
        // IGNORE OUTDATED RESPONSES
        // ==================================

        if (currentSessionVersion !== sessionVersion) {
          return;
        }

        const user = response.data?.data?.user;

        // ==================================
        // GUEST USER
        // ==================================

        if (user === null) {
          completeGuestSession();

          return;
        }

        // ==================================
        // VALIDATE AUTH USER
        // ==================================

        if (!isValidAuthUser(user)) {
          throw new Error("Invalid current user response.");
        }

        // ==================================
        // RESTORE AUTH SESSION
        // ==================================

        saveSession(user);
      } catch (error) {
        // Ignore outdated request errors.

        if (currentSessionVersion !== sessionVersion) {
          return;
        }

        const status = getErrorStatus(error);

        // ==================================
        // INVALID OR EXPIRED SESSION
        // ==================================

        if (status === 401 || status === 403) {
          completeGuestSession();

          return;
        }

        // ==================================
        // NETWORK OR SERVER ERROR
        // ==================================

        console.warn(
          "Unable to restore authentication session:",
          getErrorMessage(error),
        );

        // Allow public pages to continue rendering.

        completeGuestSession();
      }
    })().finally(() => {
      hydrationPromise = null;
    });

    return hydrationPromise;
  },

  // ========================================
  // LOGIN
  // ========================================

  login: async (payload) => {
    // Invalidate previous hydration requests.

    const currentVersion = ++sessionVersion;

    set({
      isLoading: true,
    });

    try {
      // ====================================
      // LOGIN REQUEST
      // ====================================

      const result = await loginApi(payload);

      // ====================================
      // VALIDATE USER
      // ====================================

      if (!isValidAuthUser(result.user)) {
        throw new Error("Invalid login response.");
      }

      // ====================================
      // CHECK SESSION VERSION
      // ====================================

      if (currentVersion !== sessionVersion) {
        throw new Error("Authentication session has changed.");
      }

      // ====================================
      // SAVE AUTH SESSION
      // ====================================

      // Backend sets HttpOnly authentication cookies.
      // AuthProvider manages socket initialization.

      saveSession(result.user);

      return result.user;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    } finally {
      if (currentVersion === sessionVersion) {
        set({
          isLoading: false,
          isInitialized: true,
        });
      }
    }
  },

  // ========================================
  // REGISTER
  // ========================================

  register: async (payload) => {
    set({
      isLoading: true,
    });

    try {
      // Register account and request OTP.
      await registerApi(payload);
    } catch (error) {
      throw new Error(getErrorMessage(error));
    } finally {
      set({
        isLoading: false,
      });
    }
  },

  // ========================================
  // VERIFY OTP
  // ========================================

  verifyOtp: async (payload) => {
    // Invalidate previous session requests.
    const currentVersion = ++sessionVersion;
    set({
      isLoading: true,
    });

    try {
      // ====================================
      // VERIFY OTP REQUEST
      // ====================================

      const result = await verifyOtpApi(payload);

      // ====================================
      // VALIDATE USER
      // ====================================

      if (!isValidAuthUser(result.user)) {
        throw new Error("Invalid OTP verification response.");
      }

      // ====================================
      // CHECK SESSION VERSION
      // ====================================

      if (currentVersion !== sessionVersion) {
        throw new Error("Authentication session has changed.");
      }

      // ====================================
      // SAVE AUTH SESSION
      // ====================================

      saveSession(result.user);

      return result.user;
    } catch (error) {
      throw new Error(getErrorMessage(error));
    } finally {
      if (currentVersion === sessionVersion) {
        set({
          isLoading: false,
          isInitialized: true,
        });
      }
    }
  },

  // ========================================
  // REQUEST / RESEND OTP
  // ========================================

  requestOtp: async (payload) => {
    set({
      isLoading: true,
    });

    try {
      await requestOtpApi(payload);
    } catch (error) {
      throw new Error(getErrorMessage(error));
    } finally {
      set({
        isLoading: false,
      });
    }
  },

  // ========================================
  // LOGOUT
  // ========================================

  logout: async () => {
    // Prevent existing hydration requests
    // from restoring the previous account.
    const currentVersion = ++sessionVersion;
    set({
      isLoading: true,
    });

    try {
      // ====================================
      // LOGOUT API REQUEST
      // ====================================

      // Backend revokes refresh token
      // and removes authentication cookies.

      await logoutApi();
    } catch (error) {
      const status = getErrorStatus(error);
      if (status !== 401 && status !== 403) {
        console.warn("Logout request failed:", getErrorMessage(error));
      }
    } finally {
      if (currentVersion === sessionVersion) {
        // Disconnect Socket.
        // Clear authentication state.
        // Reset user-specific stores.
        clearSession();
      }
    }
  },

  // ========================================
  // SET USER
  // ========================================

  setUser: (user) => {
    if (!isValidAuthUser(user)) {
      clearSession();
      return;
    }

    saveSession(user);
  },

  // ========================================
  // SET LOADING
  // ========================================

  setLoading: (loading) => {
    set({
      isLoading: loading,
    });
  },
}));

// ==========================================
// HANDLE EXPIRED AUTH SESSION
// ==========================================

function handleAuthExpired(): void {
  const state = useAuthStore.getState();
  if (state.user || state.isAuthenticated) {
    // Disconnect Socket and remove private data.
    clearSession();
  }
}

// ==========================================
// AUTH SESSION EVENT LISTENER
// ==========================================

if (typeof window !== "undefined") {
  window.addEventListener("kajpabo:auth-expired", handleAuthExpired);
}

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default useAuthStore;
