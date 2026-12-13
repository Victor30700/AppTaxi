import { VehicleBrand } from '../../../domain/entities/vehicle-brand.entity';
import { VehicleModel } from '../../../domain/entities/vehicle-model.entity';
import { Vehicle } from '../../../domain/entities/vehicle.entity';

export interface VehicleBrandView {
  id: string;
  name: string;
  createdAt: string;
}

export interface VehicleModelView {
  id: string;
  brandId: string;
  brandName?: string;
  name: string;
  createdAt: string;
}

export interface VehiclePhotoView {
  id: string;
  tag: string;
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
  status: string;
  plateVerificationStatus: string;
  plateVerificationNotes: string | null;
  plateVerifiedAt: string | null;
  isAssigned: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toVehicleBrandView(brand: VehicleBrand): VehicleBrandView {
  return {
    id: brand.id,
    name: brand.name,
    createdAt: brand.createdAt.toISOString(),
  };
}

export function toVehicleModelView(model: VehicleModel): VehicleModelView {
  return {
    id: model.id,
    brandId: model.brandId,
    ...(model.brandName ? { brandName: model.brandName } : {}),
    name: model.name,
    createdAt: model.createdAt.toISOString(),
  };
}

export interface VehicleListItemView {
  id: string;
  plate: string;
  brandName: string;
  modelName: string;
  year: number;
  color: string;
  photoUrl: string | null;
  status: string;
  plateVerificationStatus: string;
  hasPlatePhoto: boolean;
  isAssigned: boolean;
}

export interface VehicleCursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedVehiclesView {
  data: VehicleListItemView[];
  pagination: VehicleCursorPaginationMeta;
}

export function toVehicleListItemView(vehicle: Vehicle): VehicleListItemView {
  return {
    id: vehicle.id,
    plate: vehicle.plate,
    brandName: vehicle.brandName,
    modelName: vehicle.modelName,
    year: vehicle.year,
    color: vehicle.color,
    photoUrl: vehicle.photoUrl,
    status: vehicle.status,
    plateVerificationStatus: vehicle.plateVerificationStatus,
    hasPlatePhoto: vehicle.hasPlatePhoto,
    isAssigned: vehicle.isAssigned,
  };
}

export function toVehicleView(vehicle: Vehicle): VehicleView {
  return {
    id: vehicle.id,
    branchId: vehicle.branchId,
    brandId: vehicle.brandId,
    brandName: vehicle.brandName,
    modelId: vehicle.modelId,
    modelName: vehicle.modelName,
    plate: vehicle.plate,
    year: vehicle.year,
    color: vehicle.color,
    photoUrl: vehicle.photoUrl,
    photos: vehicle.photos.map((p) => ({
      id: p.id,
      tag: p.tag,
      photoUrl: p.photoUrl,
      updatedAt: p.updatedAt.toISOString(),
    })),
    status: vehicle.status,
    plateVerificationStatus: vehicle.plateVerificationStatus,
    plateVerificationNotes: vehicle.plateVerificationNotes,
    plateVerifiedAt: vehicle.plateVerifiedAt
      ? vehicle.plateVerifiedAt.toISOString()
      : null,
    isAssigned: vehicle.isAssigned,
    createdAt: vehicle.createdAt.toISOString(),
    updatedAt: vehicle.updatedAt.toISOString(),
  };
}
