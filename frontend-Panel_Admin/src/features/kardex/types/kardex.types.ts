import type { CursorPaginatedResponse } from '../../../types/pagination.types';
import type {
  PlateVerificationStatus,
  VehicleStatus,
} from '../../../types/vehicle.types';
import type {
  DriverAffiliateType,
  VerificationStatus,
} from '../../../types/driver.types';
import type { UserStatus } from '../../../types/auth.types';

export type VehicleKardexType =
  | 'ENTRY'
  | 'EXIT'
  | 'SWAP'
  | 'TEMP_REPLACEMENT'
  | 'RETURN_TO_PRIMARY'
  | 'MOBILE_NUMBER_CHANGE'
  | 'VEHICLE_EDIT'
  | 'PHOTO_UPDATE'
  | 'PLATE_VERIFICATION_CHANGE';

export type DriverKardexType =
  | 'ENTRY'
  | 'EXIT'
  | 'SWAP'
  | 'MOBILE_NUMBER_CHANGE'
  | 'DRIVER_EDIT'
  | 'DOCUMENT_UPDATE'
  | 'VERIFICATION_CHANGE';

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

export type PaginatedVehicleKardexResponse =
  CursorPaginatedResponse<VehicleKardexItemView>;

export interface VehicleKardexByPlateView {
  vehicle: {
    id: string;
    plate: string;
    brandName: string;
    modelName: string;
    year: number;
    color: string;
    status: VehicleStatus;
    plateVerificationStatus: PlateVerificationStatus;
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
  pagination: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
  };
}

export interface ListVehicleKardexParams {
  branchId?: string | null;
  plate?: string;
  brandModel?: string;
  reason?: string;
  movementType?: VehicleKardexType | null;
  fromDate?: string;
  toDate?: string;
  cursor?: string | null;
  limit?: number;
}

export interface VehicleKardexByPlateParams {
  plate: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string | null;
  limit?: number;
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

export type PaginatedDriverKardexResponse =
  CursorPaginatedResponse<DriverKardexItemView>;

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
    affiliateType: DriverAffiliateType | string;
    verificationStatus: VerificationStatus | string;
    status: UserStatus | string;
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
  pagination: {
    limit: number;
    nextCursor: string | null;
    hasMore: boolean;
  };
}

export interface ListDriverKardexParams {
  branchId?: string | null;
  driverId?: string | null;
  mobileUnitId?: string | null;
  mobileNumber?: string;
  movementType?: DriverKardexType | null;
  search?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string | null;
  limit?: number;
}

export interface DriverKardexByDriverParams {
  driverId?: string;
  ciNumber?: string;
  ciComplement?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string | null;
  limit?: number;
}

export interface ExportVehicleKardexPdfParams {
  branchId?: string | null;
  plate?: string;
  brandModel?: string;
  reason?: string;
  movementType?: VehicleKardexType | null;
  fromDate?: string;
  toDate?: string;
}

export interface ExportDriverKardexPdfParams {
  branchId?: string | null;
  driverId?: string;
  ciNumber?: string;
  ciComplement?: string;
  mobileUnitId?: string | null;
  mobileNumber?: string;
  movementType?: DriverKardexType | null;
  search?: string;
  fromDate?: string;
  toDate?: string;
}
