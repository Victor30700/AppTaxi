import {
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  DriverKardexDriverSummary,
  DriverKardexRecord,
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

export interface VehicleKardexPhotoRefView {
  id: string;
  tag: string;
  photoUrl: string;
}

export interface VehicleKardexItemView {
  id: string;
  eventDate: string;
  movementType: VehicleKardexType;
  reason: string;
  changedField: string | null;
  previousValue: string | null;
  newValue: string | null;
  previousPhoto: VehicleKardexPhotoRefView | null;
  newPhoto: VehicleKardexPhotoRefView | null;
  mobileUnitId: string | null;
  mobileNumber: string | null;
  previousMobileNumber: string | null;
  primaryVehicle: VehicleKardexVehicleRefView;
  incomingVehicle: VehicleKardexVehicleRefView | null;
  outgoingVehicle: VehicleKardexVehicleRefView | null;
  recordedBy: {
    id: string | null;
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
    plateVerificationStatus: string;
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

export interface DriverKardexDriverRefView {
  id: string;
  fullName: string;
  ciNumber: string | null;
}

export interface DriverKardexDocumentRefView {
  id: string;
  documentType: string;
  storagePath: string;
  signedUrl: string | null;
}

export interface DriverKardexItemView {
  id: string;
  eventDate: string;
  movementType: DriverKardexType;
  reason: string;
  changedField: string | null;
  previousValue: string | null;
  newValue: string | null;
  previousDocument: DriverKardexDocumentRefView | null;
  newDocument: DriverKardexDocumentRefView | null;
  mobileUnitId: string | null;
  mobileNumber: string | null;
  previousMobileNumber: string | null;
  incomingDriver: DriverKardexDriverRefView | null;
  outgoingDriver: DriverKardexDriverRefView | null;
  recordedBy: {
    id: string | null;
    fullName: string;
  };
}

export interface PaginatedDriverKardexView {
  data: DriverKardexItemView[];
  pagination: KardexCursorPaginationMeta;
}

export interface DriverKardexByDriverView {
  driver: {
    id: string;
    firstName: string;
    lastName: string;
    fullName: string;
    email: string | null;
    phone: string;
    ciFormatted: string;
    birthDate: string;
    address: string;
    affiliateType: string;
    verificationStatus: string;
    status: string;
  };
  currentAssignment: {
    mobileUnitId: string;
    mobileNumber: string;
    vehicle: {
      id: string;
      plate: string;
      brandName: string;
      modelName: string;
    };
  } | null;
  data: DriverKardexItemView[];
  pagination: KardexCursorPaginationMeta;
}

function toDriverRefView(
  summary: DriverKardexDriverSummary,
): DriverKardexDriverRefView {
  return {
    id: summary.id,
    fullName: `${summary.firstName} ${summary.lastName}`.trim(),
    ciNumber: summary.ciNumber,
  };
}

export function toDriverKardexItemView(
  record: DriverKardexRecord,
  signedUrls?: {
    previousDocumentUrl?: string | null;
    newDocumentUrl?: string | null;
  },
): DriverKardexItemView {
  return {
    id: record.id,
    eventDate: record.eventDate.toISOString(),
    movementType: record.movementType,
    reason: record.reason,
    changedField: record.changedField,
    previousValue: record.previousValue,
    newValue: record.newValue,
    previousDocument: record.previousDocument
      ? {
          id: record.previousDocument.id,
          documentType: record.previousDocument.documentType,
          storagePath: record.previousDocument.storagePath,
          signedUrl: signedUrls?.previousDocumentUrl ?? null,
        }
      : null,
    newDocument: record.newDocument
      ? {
          id: record.newDocument.id,
          documentType: record.newDocument.documentType,
          storagePath: record.newDocument.storagePath,
          signedUrl: signedUrls?.newDocumentUrl ?? null,
        }
      : null,
    mobileUnitId: record.mobileUnitId,
    mobileNumber: record.mobileNumber,
    previousMobileNumber: record.previousMobileNumber,
    incomingDriver: record.incomingDriver
      ? toDriverRefView(record.incomingDriver)
      : null,
    outgoingDriver: record.outgoingDriver
      ? toDriverRefView(record.outgoingDriver)
      : null,
    recordedBy: {
      id: record.recordedByUserId,
      fullName: `${record.recordedByFirstName} ${record.recordedByLastName}`.trim(),
    },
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
    changedField: record.changedField,
    previousValue: record.previousValue,
    newValue: record.newValue,
    previousPhoto: record.previousPhoto
      ? {
          id: record.previousPhoto.id,
          tag: record.previousPhoto.tag,
          photoUrl: record.previousPhoto.photoUrl,
        }
      : null,
    newPhoto: record.newPhoto
      ? {
          id: record.newPhoto.id,
          tag: record.newPhoto.tag,
          photoUrl: record.newPhoto.photoUrl,
        }
      : null,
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
