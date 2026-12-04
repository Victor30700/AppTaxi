import { Vehicle } from '../entities/vehicle.entity';
import { VehiclePhotoTag } from '../enums/fleet.enum';
import { VehicleStatus } from '../enums/vehicle-status.enum';

export interface CreateVehicleInput {
  branchId: string;
  brandId: string;
  modelId: string;
  plate: string;
  year: number;
  color: string;
  photoUrl?: string | null;
}

export interface UpdateVehicleInput {
  brandId?: string;
  modelId?: string;
  plate?: string;
  year?: number;
  color?: string;
  photoUrl?: string | null;
  status?: VehicleStatus;
}

export interface VehicleCursor {
  createdAt: Date;
  id: string;
}

export interface VehicleFilter {
  branchId?: string;
  status?: VehicleStatus;
  onlyAvailable?: boolean;
  brandId?: string;
  modelId?: string;
  search?: string;
  cursor?: VehicleCursor;
  limit?: number;
}

export abstract class VehicleRepositoryPort {
  abstract findById(id: string): Promise<Vehicle | null>;
  abstract findByNormalizedPlate(plateKey: string): Promise<Vehicle | null>;
  abstract findAll(filter: VehicleFilter): Promise<Vehicle[]>;
  abstract create(input: CreateVehicleInput): Promise<Vehicle>;
  abstract update(id: string, input: UpdateVehicleInput): Promise<Vehicle>;
  abstract upsertPhoto(
    id: string,
    tag: VehiclePhotoTag,
    photoUrl: string,
    previousTagPhotoUrl?: string | null,
  ): Promise<Vehicle>;
  abstract setAssigned(id: string, isAssigned: boolean): Promise<Vehicle>;
}
