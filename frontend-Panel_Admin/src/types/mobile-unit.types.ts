import type { CursorPaginatedResponse } from './pagination.types';
import type { PartnerAffiliateType } from './partner.types';

export interface MobileGroupView {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}

export interface MobileTypeView {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export interface AvailableMobileNumbersView {
  branchId: string;
  from: number;
  to: number;
  occupiedNumbers: string[];
  availableNumbers: string[];
}

export interface MobileUnitDriverSummary {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  ciFormatted: string;
}

export interface MobileUnitVehicleSummary {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
  year: number;
  color: string;
  photoUrl: string | null;
}

export interface MobileUnitGroupSummary {
  id: string;
  code: string;
  name: string;
}

export interface MobileUnitTypeSummary {
  id: string;
  name: string;
}

export type MobileUnitOwnerType = 'DRIVER' | 'PARTNER';

export interface MobileUnitOwnerSummary {
  driverIsOwner: boolean;
  ownerType: MobileUnitOwnerType;
  partnerId: string | null;
  ownerDriverId: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export interface MobileUnitPrimaryVehicleSummary {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
}

export interface MobileUnitView {
  id: string;
  branchId: string;
  mobileNumber: string;
  driver: MobileUnitDriverSummary;
  vehicle: MobileUnitVehicleSummary;
  primaryVehicle?: MobileUnitPrimaryVehicleSummary | null;
  group: MobileUnitGroupSummary;
  mobileType: MobileUnitTypeSummary;
  owner: MobileUnitOwnerSummary;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MobileUnitListItemView {
  id: string;
  mobileNumber: string;
  firstName: string;
  lastName: string;
  plate: string;
  groupCode: string;
  groupName: string;
}

export type PaginatedMobileUnitsResponse =
  CursorPaginatedResponse<MobileUnitListItemView>;

export interface ListMobileUnitsParams {
  branchId?: string | null;
  groupId?: string | null;
  mobileTypeId?: string | null;
  isActive?: boolean | null;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

export interface AvailableNumbersParams {
  branchId?: string | null;
  from?: number;
  to?: number;
}

export interface CreateMobileGroupPayload {
  code: string;
  name?: string;
}

export interface UpdateMobileGroupPayload {
  name?: string;
  isActive?: boolean;
}

export interface CreateMobileTypePayload {
  name: string;
  description?: string;
}

export interface CreateMobileUnitPayload {
  branchId?: string;
  mobileNumber: string;
  driverId: string;
  vehicleId: string;
  groupId: string;
  mobileTypeId: string;
  driverIsOwner: boolean;
  ownerPartnerId: string | null;
  ownerDriverId: string | null;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export interface UpdateMobileUnitPayload {
  mobileNumber?: string;
  driverId?: string;
  vehicleId?: string;
  groupId?: string;
  mobileTypeId?: string;
  driverIsOwner?: boolean;
  ownerPartnerId?: string | null;
  ownerDriverId?: string | null;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
  isTemporaryVehicleReplacement?: boolean;
  reason?: string;
}
