import type { CursorPaginatedResponse } from './pagination.types';

export type VehicleStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';

export type PlateVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type VehiclePhotoTag =
  | 'FRONT'
  | 'BACK'
  | 'SIDE_LEFT'
  | 'SIDE_RIGHT'
  | 'INTERIOR'
  | 'PLATE';

export interface VehicleBrandView {
  id: string;
  name: string;
  createdAt: string;
}

export interface VehicleModelView {
  id: string;
  brandId: string;
  brandName: string;
  name: string;
  createdAt: string;
}

export interface VehiclePhotoView {
  tag: VehiclePhotoTag;
  photoUrl: string;
  updatedAt: string;
}

export interface VehicleView {
  id: string;
  branchId: string;
  brandId: string;
  brandName: string;
  modelId: string;
  modelName: string;
  plate: string;
  year: number;
  color: string;
  photoUrl: string | null;
  photos: VehiclePhotoView[];
  status: VehicleStatus;
  plateVerificationStatus?: PlateVerificationStatus;
  plateVerificationNotes?: string | null;
  plateVerifiedAt?: string | null;
  isAssigned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleListItemView {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
  year: number;
  color: string;
  photoUrl: string | null;
  status: VehicleStatus;
  plateVerificationStatus?: PlateVerificationStatus;
  hasPlatePhoto?: boolean;
  isAssigned: boolean;
}

export type PaginatedVehiclesResponse =
  CursorPaginatedResponse<VehicleListItemView>;

export interface ListVehiclesParams {
  branchId?: string | null;
  onlyAvailable?: boolean;
  status?: VehicleStatus | null;
  brandId?: string | null;
  modelId?: string | null;
  search?: string;
  cursor?: string | null;
  limit?: number;
}

export interface CreateVehicleBrandPayload {
  name: string;
}

export interface CreateVehicleModelPayload {
  brandId: string;
  name: string;
}

export interface CreateVehiclePayload {
  branchId?: string;
  modelId: string;
  plate: string;
  year: number;
  color: string;
}

export interface UpdateVehiclePayload {
  modelId?: string;
  plate?: string;
  year?: number;
  color?: string;
  status?: VehicleStatus;
  reason?: string;
}

export interface UploadVehiclePhotoResponse {
  tag: VehiclePhotoTag;
  photoUrl: string;
}
