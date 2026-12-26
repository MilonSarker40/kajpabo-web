export type UserRole = "ADMIN" | "CLIENT" | "EMPLOYEE";

// ==========================================
// AUTH USER
// ==========================================

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
}

// ==========================================
// AUTH RESPONSE
// ==========================================

export interface AuthResponse {
  user: AuthUser;
}

// ==========================================
// REGISTER PAYLOAD
// ==========================================

export interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  role: "CLIENT" | "EMPLOYEE";
  password: string;
}

// ==========================================
// LOGIN PAYLOAD
// ==========================================

export interface LoginPayload {
  email: string;
  password: string;
}

// ==========================================
// OTP PAYLOAD
// ==========================================

export interface VerifyOtpPayload {
  phone: string;
  code: string;
}

export interface RequestOtpPayload {
  phone: string;
}

// ==========================================
// REGISTRATION RESPONSE
// ==========================================

export interface RegistrationResponse {
  message: string;
  expiresInSeconds: number;
}

// ==========================================
// API RESPONSE
// ==========================================

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
