export interface Resume {
  id: string;
  userId: string;
  title: string;
  fileUrl: string;
  isDefault: boolean;
  cvId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ResumeUploadPayload {
  title: string;
  file: File;
  cvId?: string;
}

export interface ResumeApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
