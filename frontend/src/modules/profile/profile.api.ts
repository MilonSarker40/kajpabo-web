import apiClient from "@/lib/axios";
import API_ENDPOINTS from "@/lib/api-endpoints";

// ==========================================
// API RESPONSE
// ==========================================

export interface ProfileApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

// ==========================================
// PROFILE PAYLOAD
// ==========================================

export interface ProfilePayload {
  headline?: string | null;
  summary?: string | null;
  dateOfBirth?: string | null;
  district?: string | null;
  address?: string | null;
  skills?: string[];
  education?: unknown;
  experience?: unknown;
  portfolioUrl?: string | null;
  availability?: string | null;
  draftData?: Record<string, unknown> | null;
  completedSteps?: number;
}

// ==========================================
// PRIVATE EMPLOYEE PROFILE
// ==========================================

export interface Profile {
  id: string;
  userId: string;
  headline?: string | null;
  summary?: string | null;
  dateOfBirth?: string | null;
  district?: string | null;
  address?: string | null;
  skills: string[];
  education?: unknown;
  experience?: unknown;
  portfolioUrl?: string | null;
  availability?: string | null;
  profileCompleted?: boolean;
  completedSteps?: number;
  draftData?: Record<string, unknown> | null;
}

export interface ProfileResume {
  id: string;
  title: string;
  fileUrl: string;
  isDefault: boolean;
  createdAt: string;
}

export interface ProfileUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  status?: string;
  avatarUrl?: string | null;
  profile: Profile | null;
  resumes: ProfileResume[];
}

// ==========================================
// AVATAR RESPONSE
// ==========================================

export interface AvatarResponse {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

// ==========================================
// PUBLIC PROFILE RESPONSE
// Only contains fields exposed by the public endpoint.
// ==========================================

export interface PublicProfileEducation {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  department: string;
  startYear: string;
  endYear: string;
  description: string;
}

export interface PublicProfileExperience {
  company: string;
  position: string;
  jobTitle: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  description: string;
}

export interface PublicProfile {
  headline: string | null;
  summary: string | null;
  district: string | null;
  skills: string[];
  education: PublicProfileEducation[];
  experience: PublicProfileExperience[];
  portfolioUrl: string | null;
  availability: string | null;
  profileCompleted: boolean;
}

export interface PublicProfileResponse {
  id: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
  profile: PublicProfile;
}

// ==========================================
// PROFILE API
// ==========================================

export const profileApi = {
  // GET /profiles/me
  async getMyProfile(): Promise<ProfileUser> {
    const response = await apiClient.get<ProfileApiResponse<ProfileUser>>(
      API_ENDPOINTS.PROFILE.ME,
    );
    return response.data.data;
  },

  // PATCH /profiles/me
  // Backend upsert creates a profile if it does not exist.
  async createProfile(payload: ProfilePayload): Promise<Profile> {
    const response = await apiClient.patch<ProfileApiResponse<Profile>>(
      API_ENDPOINTS.PROFILE.ME,
      payload,
    );
    return response.data.data;
  },

  // PATCH /profiles/me
  async updateProfile(payload: Partial<ProfilePayload>): Promise<Profile> {
    const response = await apiClient.patch<ProfileApiResponse<Profile>>(
      API_ENDPOINTS.PROFILE.ME,
      payload,
    );
    return response.data.data;
  },

  // PATCH /profiles/me/progress
  async updateProfileProgress(completedSteps: number): Promise<Profile> {
    const response = await apiClient.patch<ProfileApiResponse<Profile>>(
      API_ENDPOINTS.PROFILE.PROGRESS,
      { completedSteps },
    );
    return response.data.data;
  },

  // PATCH /profiles/me/avatar
  async uploadAvatar(file: File): Promise<AvatarResponse> {
    const formData = new FormData();
    formData.append("avatar", file);
    const response = await apiClient.patch<ProfileApiResponse<AvatarResponse>>(
      API_ENDPOINTS.PROFILE.AVATAR,
      formData,
    );
    return response.data.data;
  },

  // DELETE /profiles/me/avatar
  async removeAvatar(): Promise<AvatarResponse> {
    const response = await apiClient.delete<ProfileApiResponse<AvatarResponse>>(
      API_ENDPOINTS.PROFILE.AVATAR,
    );
    return response.data.data;
  },

  // GET /profiles/:userId
  async getPublicProfile(userId: string): Promise<PublicProfileResponse> {
    const response = await apiClient.get<
      ProfileApiResponse<PublicProfileResponse>
    >(API_ENDPOINTS.PROFILE.PUBLIC(encodeURIComponent(userId)));
    return response.data.data;
  },
};

export default profileApi;
