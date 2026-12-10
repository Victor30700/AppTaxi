import {
  MobileGroup,
  MobileType,
  MobileUnit,
} from '../../../domain/entities/mobile-unit.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import { MobileUnitListRecord } from '../../../domain/ports/mobile-unit-repository.port';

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

export interface MobileUnitView {
  id: string;
  branchId: string;
  mobileNumber: string;
  driver: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    ciFormatted: string;
  };
  vehicle: {
    id: string;
    plate: string;
    brandName: string;
    modelName: string;
    year: number;
    color: string;
    photoUrl: string | null;
  };
  primaryVehicle: {
    id: string;
    plate: string;
    brandName: string;
    modelName: string;
  };
  group: {
    id: string;
    code: string;
    name: string;
  };
  mobileType: {
    id: string;
    name: string;
  };
  owner: {
    driverIsOwner: boolean;
    ownerType: 'DRIVER' | 'PARTNER';
    partnerId: string | null;
    ownerDriverId: string | null;
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
    entryDate: string;
    affiliateType: PartnerAffiliateType;
  };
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

export interface MobileUnitCursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedMobileUnitsView {
  data: MobileUnitListItemView[];
  pagination: MobileUnitCursorPaginationMeta;
}

export function toMobileUnitListItemView(
  record: MobileUnitListRecord,
): MobileUnitListItemView {
  return {
    id: record.id,
    mobileNumber: record.mobileNumber,
    firstName: record.firstName,
    lastName: record.lastName,
    plate: record.plate,
    groupCode: record.groupCode,
    groupName: record.groupName,
  };
}

export function toMobileGroupView(group: MobileGroup): MobileGroupView {
  return {
    id: group.id,
    code: group.code,
    name: group.name,
    isActive: group.isActive,
  };
}

export function toMobileTypeView(type: MobileType): MobileTypeView {
  return {
    id: type.id,
    name: type.name,
    description: type.description,
    isActive: type.isActive,
  };
}

export function toMobileUnitView(unit: MobileUnit): MobileUnitView {
  return {
    id: unit.id,
    branchId: unit.branchId,
    mobileNumber: unit.mobileNumber,
    driver: {
      id: unit.driverId,
      firstName: unit.driverFirstName,
      lastName: unit.driverLastName,
      fullName: `${unit.driverFirstName} ${unit.driverLastName}`.trim(),
      phone: unit.driverPhone,
      ciFormatted: unit.driverCiFormatted,
    },
    vehicle: {
      id: unit.vehicleId,
      plate: unit.vehiclePlate,
      brandName: unit.vehicleBrandName,
      modelName: unit.vehicleModelName,
      year: unit.vehicleYear,
      color: unit.vehicleColor,
      photoUrl: unit.vehiclePhotoUrl,
    },
    primaryVehicle: {
      id: unit.primaryVehicleId,
      plate: unit.primaryVehiclePlate,
      brandName: unit.primaryVehicleBrandName,
      modelName: unit.primaryVehicleModelName,
    },
    group: {
      id: unit.groupId,
      code: unit.groupCode,
      name: unit.groupName,
    },
    mobileType: {
      id: unit.mobileTypeId,
      name: unit.mobileTypeName,
    },
    owner: {
      driverIsOwner: unit.driverIsOwner,
      ownerType:
        unit.driverIsOwner || unit.ownerDriverId !== null
          ? 'DRIVER'
          : 'PARTNER',
      partnerId: unit.ownerPartnerId,
      ownerDriverId: unit.driverIsOwner ? unit.driverId : unit.ownerDriverId,
      firstName: unit.ownerFirstName,
      lastName: unit.ownerLastName,
      fullName: `${unit.ownerFirstName} ${unit.ownerLastName}`.trim(),
      phone: unit.ownerPhone,
      entryDate: unit.entryDate.toISOString().slice(0, 10),
      affiliateType: unit.affiliateType,
    },
    isActive: unit.isActive,
    createdAt: unit.createdAt.toISOString(),
    updatedAt: unit.updatedAt.toISOString(),
  };
}
