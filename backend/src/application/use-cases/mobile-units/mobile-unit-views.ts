import {
  MobileGroup,
  MobileType,
  MobileUnit,
} from '../../../domain/entities/mobile-unit.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import { VerificationStatus } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import { MobileUnitListRecord } from '../../../domain/ports/mobile-unit-repository.port';

export interface MobileGroupView {
  id: string;
  code: string;
  name: string;
  rangeStart: number | null;
  rangeEnd: number | null;
  rangeLabel: string | null;
  isActive: boolean;
}

export function formatMobileRangeLabel(
  rangeStart: number | null,
  rangeEnd: number | null,
): string | null {
  if (rangeStart === null || rangeEnd === null) {
    return null;
  }
  const pad = (n: number) => (n < 10 ? String(n).padStart(2, '0') : String(n));
  return `${pad(rangeStart)}-${pad(rangeEnd)}`;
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
    verificationStatus: VerificationStatus;
  };
  vehicle: {
    id: string;
    plate: string;
    brandName: string;
    modelName: string;
    year: number;
    color: string;
    photoUrl: string | null;
    status: VehicleStatus;
    plateVerificationStatus: VerificationStatus;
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
  canReceiveTrips: boolean;
  tripBlockingReasons: string[];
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
    rangeStart: group.rangeStart,
    rangeEnd: group.rangeEnd,
    rangeLabel: formatMobileRangeLabel(group.rangeStart, group.rangeEnd),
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
  const tripBlockingReasons: string[] = [];
  if (!unit.isActive) {
    tripBlockingReasons.push('El móvil se encuentra inactivo.');
  }
  if (unit.driverVerificationStatus === VerificationStatus.PENDING) {
    tripBlockingReasons.push(
      'Carnet del conductor pendiente de verificación.',
    );
  } else if (unit.driverVerificationStatus === VerificationStatus.REJECTED) {
    tripBlockingReasons.push('Carnet del conductor rechazado.');
  }
  if (unit.vehicleStatus !== VehicleStatus.ACTIVE) {
    tripBlockingReasons.push(
      `El vehículo no está en estado operativo ACTIVE (actual: ${unit.vehicleStatus}).`,
    );
  }
  if (unit.vehiclePlateVerificationStatus === VerificationStatus.PENDING) {
    tripBlockingReasons.push(
      'Placa del vehículo pendiente de verificación.',
    );
  } else if (
    unit.vehiclePlateVerificationStatus === VerificationStatus.REJECTED
  ) {
    tripBlockingReasons.push('Placa del vehículo rechazada.');
  }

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
      verificationStatus: unit.driverVerificationStatus,
    },
    vehicle: {
      id: unit.vehicleId,
      plate: unit.vehiclePlate,
      brandName: unit.vehicleBrandName,
      modelName: unit.vehicleModelName,
      year: unit.vehicleYear,
      color: unit.vehicleColor,
      photoUrl: unit.vehiclePhotoUrl,
      status: unit.vehicleStatus,
      plateVerificationStatus: unit.vehiclePlateVerificationStatus,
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
    canReceiveTrips: tripBlockingReasons.length === 0,
    tripBlockingReasons,
    createdAt: unit.createdAt.toISOString(),
    updatedAt: unit.updatedAt.toISOString(),
  };
}
