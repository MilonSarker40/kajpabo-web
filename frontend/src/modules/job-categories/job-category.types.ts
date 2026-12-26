export interface JobCategory {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  /** Provided by the public active-categories endpoint. */
  _count?: { jobs: number };
}

export interface CreateJobCategoryPayload {
  name: string;
}

export interface UpdateJobCategoryPayload {
  name?: string;
  isActive?: boolean;
}

export interface JobCategoryApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const MAX_CATEGORY_NAME_LENGTH = 100;
export const MIN_CATEGORY_NAME_LENGTH = 2;
