import { Partner } from '../entities/partner.entity';
import { PartnerAffiliateType } from '../enums/fleet.enum';

export interface CreatePartnerInput {
  branchId: string;
  firstName: string;
  lastName: string;
  phone: string;
  entryDate: Date;
  affiliateType: PartnerAffiliateType;
}

export interface UpdatePartnerInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  entryDate?: Date;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
}

export interface PartnerCursor {
  createdAt: Date;
  id: string;
}

export interface PartnerFilter {
  branchId?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
  search?: string;
  cursor?: PartnerCursor;
  limit?: number;
}

export abstract class PartnerRepositoryPort {
  abstract findById(id: string): Promise<Partner | null>;
  abstract findByBranchAndPhone(
    branchId: string,
    phone: string,
  ): Promise<Partner | null>;
  abstract findAll(filter: PartnerFilter): Promise<Partner[]>;
  abstract create(input: CreatePartnerInput): Promise<Partner>;
  abstract update(id: string, input: UpdatePartnerInput): Promise<Partner>;
}
