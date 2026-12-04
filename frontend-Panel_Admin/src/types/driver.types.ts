import type { UserSummary } from './auth.types';
import type { DepartmentCode } from './branch.types';

export type DriverAffiliateType = 'SOCIO_TITULAR' | 'INQUILINO' | 'ASALARIADO';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type DriverCiSide = 'ci-front' | 'ci-back';

export interface DriverProfileView {
  userId: string;
  branchId: string;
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

export interface ListDriversParams {
  branchId?: string | null;
  verificationStatus?: VerificationStatus | null;
  onlyAvailable?: boolean;
  search?: string;
  limit?: number;
}

export interface CreateDriverPayload {
  branchId?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone: string;
  password: string;
  birthDate: string;
  ciNumber: string;
  ciComplement?: string;
  ciIssuedDept: DepartmentCode;
  address: string;
  affiliateType?: DriverAffiliateType;
}

export interface UpdateDriverPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  birthDate?: string;
  ciNumber?: string;
  ciComplement?: string;
  ciIssuedDept?: DepartmentCode;
  address?: string;
  affiliateType?: DriverAffiliateType;
}

export interface VerifyDriverPayload {
  status: VerificationStatus;
  notes?: string;
}

export interface UploadDriverCiResponse {
  path: string;
  signedUrl: string;
}
