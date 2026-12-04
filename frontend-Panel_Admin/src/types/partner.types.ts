export type PartnerAffiliateType = 'SOCIO' | 'INQUILINO';

export interface PartnerView {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ListPartnersParams {
  branchId?: string | null;
  affiliateType?: PartnerAffiliateType | null;
  isActive?: boolean | null;
  search?: string;
  limit?: number;
}

export interface CreatePartnerPayload {
  branchId?: string;
  firstName: string;
  lastName: string;
  phone: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export interface UpdatePartnerPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
}
