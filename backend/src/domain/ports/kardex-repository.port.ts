import { VehicleKardexType } from '../enums/kardex.enum';

export interface CreateVehicleKardexEntryInput {
  branchId: string;
  mobileUnitId?: string;
  mobileNumber: string;
  previousMobileNumber?: string | null;
  movementType: VehicleKardexType;
  primaryVehicleId: string;
  outgoingVehicleId?: string | null;
  incomingVehicleId?: string | null;
  reason: string;
  recordedByUserId: string;
}

export interface VehicleKardexCursor {
  eventDate: Date;
  id: string;
}

export interface VehicleKardexFilter {
  branchId?: string;
  vehicleId?: string;
  plate?: string;
  brandModel?: string;
  reason?: string;
  movementType?: VehicleKardexType;
  fromDate?: Date;
  toDate?: Date;
  cursor?: VehicleKardexCursor;
  limit?: number;
}

export interface VehicleKardexVehicleSummary {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
}

export interface VehicleKardexRecord {
  id: string;
  branchId: string;
  eventDate: Date;
  movementType: VehicleKardexType;
  reason: string;
  mobileUnitId: string;
  mobileNumber: string;
  previousMobileNumber: string | null;
  primaryVehicle: VehicleKardexVehicleSummary;
  incomingVehicle: VehicleKardexVehicleSummary | null;
  outgoingVehicle: VehicleKardexVehicleSummary | null;
  recordedByUserId: string;
  recordedByFirstName: string;
  recordedByLastName: string;
}

export abstract class KardexRepositoryPort {
  abstract findVehicleKardex(
    filter: VehicleKardexFilter,
  ): Promise<VehicleKardexRecord[]>;
}
