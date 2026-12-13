import { Vehicle } from '../entities/vehicle.entity';
import { VehiclePhotoTag } from '../enums/fleet.enum';
import { VerificationStatus } from '../enums/user-role.enum';
import { VehicleStatus } from '../enums/vehicle-status.enum';
import { CreateVehicleKardexEntryInput } from './kardex-repository.port';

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
  plateVerificationStatus?: VerificationStatus;
  plateVerificationNotes?: string | null;
  plateVerifiedAt?: Date | null;
  plateVerifiedByUserId?: string | null;
  archiveCurrentPlatePhoto?: boolean;
  vehicleKardexEntries?: CreateVehicleKardexEntryInput[];
}

export interface UpsertVehiclePhotoOptions {
  previousTagPhotoUrl?: string | null;
  archivePrevious?: boolean;
  resetPlateVerification?: boolean;
  kardexEntries?: CreateVehicleKardexEntryInput[];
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
  abstract findPendingPlateVerifications(limit: number): Promise<Vehicle[]>;
  abstract create(input: CreateVehicleInput): Promise<Vehicle>;
  abstract update(id: string, input: UpdateVehicleInput): Promise<Vehicle>;
  abstract upsertPhoto(
    id: string,
    tag: VehiclePhotoTag,
    photoUrl: string,
    options?: UpsertVehiclePhotoOptions,
  ): Promise<{ vehicle: Vehicle; photoId: string }>;
  abstract setAssigned(id: string, isAssigned: boolean): Promise<Vehicle>;
}
