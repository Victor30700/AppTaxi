import {
  MobileGroup,
  MobileType,
  MobileUnit,
} from '../entities/mobile-unit.entity';
import { PartnerAffiliateType } from '../enums/fleet.enum';
import {
  CreateDriverKardexEntryInput,
  CreateVehicleKardexEntryInput,
} from './kardex-repository.port';

export interface CreateMobileUnitInput {
  branchId: string;
  mobileNumber: string;
  driverId: string;
  vehicleId: string;
  primaryVehicleId: string;
  groupId: string;
  mobileTypeId: string;
  driverIsOwner: boolean;
  ownerPartnerId: string | null;
  ownerDriverId: string | null;
  entryDate: Date;
  affiliateType: PartnerAffiliateType;
  vehicleKardexEntries?: CreateVehicleKardexEntryInput[];
  driverKardexEntries?: CreateDriverKardexEntryInput[];
}

export interface UpdateMobileUnitInput {
  mobileNumber?: string;
  driverId?: string;
  vehicleId?: string;
  primaryVehicleId?: string;
  groupId?: string;
  mobileTypeId?: string;
  driverIsOwner?: boolean;
  ownerPartnerId?: string | null;
  ownerDriverId?: string | null;
  entryDate?: Date;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
  vehicleKardexEntries?: CreateVehicleKardexEntryInput[];
  driverKardexEntries?: CreateDriverKardexEntryInput[];
}

export interface MobileUnitCursor {
  createdAt: Date;
  id: string;
}

export interface MobileUnitListRecord {
  id: string;
  mobileNumber: string;
  firstName: string;
  lastName: string;
  plate: string;
  groupCode: string;
  groupName: string;
  createdAt: Date;
}

export interface MobileUnitFilter {
  branchId?: string;
  groupId?: string;
  mobileTypeId?: string;
  isActive?: boolean;
  search?: string;
  cursor?: MobileUnitCursor;
  limit?: number;
}

export abstract class MobileUnitRepositoryPort {
  abstract findAllGroups(): Promise<MobileGroup[]>;
  abstract findGroupById(id: string): Promise<MobileGroup | null>;
  abstract findGroupByCode(code: string): Promise<MobileGroup | null>;
  abstract findOverlappingGroupRange(
    rangeStart: number,
    rangeEnd: number,
    excludeId?: string,
  ): Promise<MobileGroup | null>;
  abstract createGroup(
    code: string,
    name: string,
    rangeStart: number | null,
    rangeEnd: number | null,
  ): Promise<MobileGroup>;
  abstract updateGroup(
    id: string,
    input: {
      name?: string;
      rangeStart?: number | null;
      rangeEnd?: number | null;
      isActive?: boolean;
    },
  ): Promise<MobileGroup | null>;

  abstract findAllTypes(): Promise<MobileType[]>;
  abstract findTypeById(id: string): Promise<MobileType | null>;
  abstract findTypeByName(name: string): Promise<MobileType | null>;
  abstract createType(
    name: string,
    description: string | null,
  ): Promise<MobileType>;

  abstract findById(id: string): Promise<MobileUnit | null>;
  abstract findActiveByBranchAndNumber(
    branchId: string,
    mobileNumber: string,
  ): Promise<MobileUnit | null>;
  abstract findActiveByDriverId(driverId: string): Promise<MobileUnit | null>;
  abstract findActiveByVehicleId(vehicleId: string): Promise<MobileUnit | null>;
  abstract findActiveNumbersByBranch(branchId: string): Promise<string[]>;
  abstract findAll(filter: MobileUnitFilter): Promise<MobileUnitListRecord[]>;
  abstract create(input: CreateMobileUnitInput): Promise<MobileUnit>;
  abstract update(
    id: string,
    input: UpdateMobileUnitInput,
    previousVehicleId: string,
  ): Promise<MobileUnit>;
}
