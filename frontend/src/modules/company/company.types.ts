export interface Company {
  id: string;
  userId: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  logoUrl: string | null;
  industry: string | null;
  size: string | null;
  address: string | null;
  district: string | null;
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanyPayload {
  name: string;
  description?: string | null;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  address?: string | null;
  district?: string | null;
}

export interface CompanyState {
  companies: Company[];
  selectedCompany: Company | null;
  loading: boolean;
  updating: boolean;
  uploadingLogo: boolean;
  deleting: boolean;
  error: string | null;
}

export interface CompanyApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
