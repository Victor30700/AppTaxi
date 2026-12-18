import type { UserStatus, UserSummary } from './auth.types';
import type { DepartmentCode } from './branch.types';
import type { CursorPaginatedResponse } from './pagination.types';

export type DriverAffiliateType = 'SOCIO_TITULAR' | 'INQUILINO' | 'ASALARIADO';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type DriverCiSide = 'ci-front' | 'ci-back';

export interface DriverProfileView {
  birthDate: string;
  ciNumber: string;
  ciComplement: string | null;
  ciIssuedDept: DepartmentCode;
  ciFormatted: string;
  address: string;
  ciFrontUrl: string | null;
  ciBackUrl: string | null;
  affiliateType: DriverAffiliateType;
  verificationStatus: VerificationStatus;
  verificationNotes: string | null;
  isAvailable: boolean;
  dailyQuotaPaidUntil: string | null;
  ratingAvg: number;
  totalTrips: number;
}

export interface DriverView {
  user: UserSummary;
  profile: DriverProfileView;
}

export interface DriverListItemView {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  ciNumber: string;
  ciComplement: string | null;
  ciIssuedDept: DepartmentCode;
  verificationStatus: VerificationStatus;
  hasCiPhotos?: boolean;
  status: UserStatus;
}

export type PaginatedDriversResponse =
  CursorPaginatedResponse<DriverListItemView>;

export interface ListDriversParams {
  branchId?: string | null;
  verificationStatus?: VerificationStatus | null;
  onlyAvailable?: boolean;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

export interface CreateDriverPayload {
  branchId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode?: string;
  phone: string;
  birthDate: string;
  ciNumber: string;
  ciComplement?: string;
  ciIssuedDept: DepartmentCode;
  address: string;
  affiliateType?: DriverAffiliateType;
}

export interface UpdateDriverPayload {
  branchId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneCountryCode?: string;
  phone?: string;
  birthDate?: string;
  ciNumber?: string;
  ciComplement?: string | null;
  ciIssuedDept?: DepartmentCode;
  address?: string;
  affiliateType?: DriverAffiliateType;
  reason?: string;
}

export interface VerifyDriverPayload {
  status: VerificationStatus;
  notes: string;
}

export interface UploadDriverCiResponse {
  path: string;
  signedUrl: string;
}
