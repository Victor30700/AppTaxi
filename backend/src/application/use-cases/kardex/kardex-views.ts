import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  VehicleKardexRecord,
  VehicleKardexVehicleSummary,
} from '../../../domain/ports/kardex-repository.port';

export interface VehicleKardexVehicleRefView {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
  brandModel: string;
}

export interface VehicleKardexItemView {
  id: string;
  eventDate: string;
  movementType: VehicleKardexType;
  reason: string;
  mobileUnitId: string;
  mobileNumber: string;
  previousMobileNumber: string | null;
  primaryVehicle: VehicleKardexVehicleRefView;
  incomingVehicle: VehicleKardexVehicleRefView | null;
  outgoingVehicle: VehicleKardexVehicleRefView | null;
  recordedBy: {
    id: string;
    fullName: string;
  };
}

export interface KardexCursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedVehicleKardexView {
  data: VehicleKardexItemView[];
  pagination: KardexCursorPaginationMeta;
}

export interface VehicleKardexByPlateView {
  vehicle: {
    id: string;
    plate: string;
    brandName: string;
    modelName: string;
    year: number;
    color: string;
    status: VehicleStatus;
    isAssigned: boolean;
  };
  currentAssignment: {
    mobileUnitId: string;
    mobileNumber: string;
    driver: {
      id: string;
      fullName: string;
    };
  } | null;
  data: VehicleKardexItemView[];
  pagination: KardexCursorPaginationMeta;
}

function toVehicleRefView(
  summary: VehicleKardexVehicleSummary,
): VehicleKardexVehicleRefView {
  return {
    id: summary.id,
    plate: summary.plate,
    brandName: summary.brandName,
    modelName: summary.modelName,
    brandModel: `${summary.brandName} ${summary.modelName}`.trim(),
  };
}

export function toVehicleKardexItemView(
  record: VehicleKardexRecord,
): VehicleKardexItemView {
  return {
    id: record.id,
    eventDate: record.eventDate.toISOString(),
    movementType: record.movementType,
    reason: record.reason,
    mobileUnitId: record.mobileUnitId,
    mobileNumber: record.mobileNumber,
    previousMobileNumber: record.previousMobileNumber,
    primaryVehicle: toVehicleRefView(record.primaryVehicle),
    incomingVehicle: record.incomingVehicle
      ? toVehicleRefView(record.incomingVehicle)
      : null,
    outgoingVehicle: record.outgoingVehicle
      ? toVehicleRefView(record.outgoingVehicle)
      : null,
    recordedBy: {
      id: record.recordedByUserId,
      fullName: `${record.recordedByFirstName} ${record.recordedByLastName}`.trim(),
    },
  };
}
