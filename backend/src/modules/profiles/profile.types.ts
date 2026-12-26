import type { Request } from "express";

import type {
  EducationItemDto,
  ExperienceItemDto,
  UpdateProfileDto,
  ProfileProgressDto,
} from "./profile.validation";

// ==========================================
// AUTHENTICATED REQUEST
// ==========================================
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: "ADMIN" | "CLIENT" | "EMPLOYEE";
  };
}

// ==========================================
// PROFILE EDUCATION TYPE
// ==========================================
export type ProfileEducation = EducationItemDto;

// ==========================================
// PROFILE EXPERIENCE TYPE
// ==========================================
export type ProfileExperience = ExperienceItemDto;

// ==========================================
// UPDATE PROFILE INPUT
// ==========================================
export type UpdateProfileInput = UpdateProfileDto;

// ==========================================
// PROFILE PROGRESS INPUT
// ==========================================
export type ProfileProgressInput = ProfileProgressDto;
