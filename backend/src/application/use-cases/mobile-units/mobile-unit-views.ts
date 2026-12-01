import {
  MobileGroup,
  MobileType,
  MobileUnit,
} from '../../../domain/entities/mobile-unit.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';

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
    partnerId: string | null;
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
      partnerId: unit.ownerPartnerId,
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
