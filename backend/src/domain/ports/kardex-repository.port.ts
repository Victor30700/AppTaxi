import { VehiclePhotoTag } from '../enums/fleet.enum';
import {
  DriverDocumentType,
  DriverKardexType,
  VehicleKardexType,
} from '../enums/kardex.enum';

export interface CreateVehicleKardexEntryInput {
  branchId: string;
  mobileUnitId?: string | null;
  mobileNumber?: string | null;
  previousMobileNumber?: string | null;
  movementType: VehicleKardexType;
  primaryVehicleId: string;
  outgoingVehicleId?: string | null;
  incomingVehicleId?: string | null;
  reason: string;
  changedField?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  previousPhotoId?: string | null;
  newPhotoId?: string | null;
  recordedByUserId: string | null;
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

export interface VehicleKardexPhotoSummary {
  id: string;
  tag: VehiclePhotoTag;
  photoUrl: string;
}

export interface VehicleKardexRecord {
  id: string;
  branchId: string;
  eventDate: Date;
  movementType: VehicleKardexType;
  reason: string;
  changedField: string | null;
  previousValue: string | null;
  newValue: string | null;
  previousPhoto: VehicleKardexPhotoSummary | null;
  newPhoto: VehicleKardexPhotoSummary | null;
  mobileUnitId: string | null;
  mobileNumber: string | null;
  previousMobileNumber: string | null;
  primaryVehicle: VehicleKardexVehicleSummary;
  incomingVehicle: VehicleKardexVehicleSummary | null;
  outgoingVehicle: VehicleKardexVehicleSummary | null;
  recordedByUserId: string | null;
  recordedByFirstName: string;
  recordedByLastName: string;
}

export interface CreateDriverKardexEntryInput {
  branchId: string;
  mobileUnitId?: string | null;
  mobileNumber?: string | null;
  previousMobileNumber?: string | null;
  movementType: DriverKardexType;
  incomingDriverId?: string | null;
  outgoingDriverId?: string | null;
  reason: string;
  changedField?: string | null;
  previousValue?: string | null;
  newValue?: string | null;
  previousDocumentId?: string | null;
  newDocumentId?: string | null;
  recordedByUserId: string | null;
}

export interface DriverKardexFilter {
  branchId?: string;
  driverId?: string;
  mobileUnitId?: string;
  mobileNumber?: string;
  movementType?: DriverKardexType;
  search?: string;
  fromDate?: Date;
  toDate?: Date;
  cursor?: VehicleKardexCursor;
  limit?: number;
}

export interface DriverKardexDriverSummary {
  id: string;
  firstName: string;
  lastName: string;
  ciNumber: string | null;
}

export interface DriverKardexDocumentSummary {
  id: string;
  documentType: DriverDocumentType;
  storagePath: string;
}

export interface DriverKardexRecord {
  id: string;
  branchId: string;
  eventDate: Date;
  movementType: DriverKardexType;
  reason: string;
  changedField: string | null;
  previousValue: string | null;
  newValue: string | null;
  previousDocument: DriverKardexDocumentSummary | null;
  newDocument: DriverKardexDocumentSummary | null;
  mobileUnitId: string | null;
  mobileNumber: string | null;
  previousMobileNumber: string | null;
  incomingDriver: DriverKardexDriverSummary | null;
  outgoingDriver: DriverKardexDriverSummary | null;
  recordedByUserId: string | null;
  recordedByFirstName: string;
  recordedByLastName: string;
}

export abstract class KardexRepositoryPort {
  abstract findVehicleKardex(
    filter: VehicleKardexFilter,
  ): Promise<VehicleKardexRecord[]>;

  abstract findDriverKardex(
    filter: DriverKardexFilter,
  ): Promise<DriverKardexRecord[]>;
}
