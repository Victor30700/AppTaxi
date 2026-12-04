import type { CursorPaginatedResponse } from './pagination.types';

export type PartnerAffiliateType = 'SOCIO' | 'INQUILINO';

export interface PartnerView {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  phoneCountryCode?: string;
  phoneNumber?: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PaginatedPartnersResponse = CursorPaginatedResponse<PartnerView>;

export interface ListPartnersParams {
  branchId?: string | null;
  affiliateType?: PartnerAffiliateType | null;
  isActive?: boolean | null;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

export interface CreatePartnerPayload {
  branchId?: string;
  firstName: string;
  lastName: string;
  phoneCountryCode?: string;
  phone: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export interface UpdatePartnerPayload {
  firstName?: string;
  lastName?: string;
  phoneCountryCode?: string;
  phone?: string;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
}
