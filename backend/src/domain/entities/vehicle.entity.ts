import { VehiclePhotoTag } from '../enums/fleet.enum';
import { VerificationStatus } from '../enums/user-role.enum';
import { VehicleStatus } from '../enums/vehicle-status.enum';
import { ValidationDomainException } from '../exceptions/domain.exception';
import { normalizeVehiclePlate } from '../value-objects/vehicle-plate.vo';

export interface VehiclePhoto {
  id: string;
  tag: VehiclePhotoTag;
  photoUrl: string;
  updatedAt: Date;
}

export interface VehicleProps {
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
  photos: VehiclePhoto[];
  hasPlatePhoto?: boolean;
  status: VehicleStatus;
  plateVerificationStatus: VerificationStatus;
  plateVerificationNotes: string | null;
  plateVerifiedAt: Date | null;
  plateVerifiedByUserId: string | null;
  isAssigned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export class Vehicle {
  readonly id: string;
  readonly branchId: string;
  readonly brandId: string;
  readonly brandName: string;
  readonly modelId: string;
  readonly modelName: string;
  readonly plate: string;
  readonly year: number;
  readonly color: string;
  readonly photoUrl: string | null;
  readonly photos: VehiclePhoto[];
  readonly hasPlatePhoto: boolean;
  readonly status: VehicleStatus;
  readonly plateVerificationStatus: VerificationStatus;
  readonly plateVerificationNotes: string | null;
  readonly plateVerifiedAt: Date | null;
  readonly plateVerifiedByUserId: string | null;
  readonly isAssigned: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: VehicleProps) {
    Vehicle.assertValidYear(props.year);
    const validatedPlate = normalizeVehiclePlate(props.plate);
    this.id = props.id;
    this.branchId = props.branchId;
    this.brandId = props.brandId;
    this.brandName = props.brandName;
    this.modelId = props.modelId;
    this.modelName = props.modelName;
    this.plate = validatedPlate;
    this.year = props.year;
    this.color = props.color.trim();
    this.photoUrl = props.photoUrl;
    this.photos = props.photos;
    this.hasPlatePhoto =
      props.hasPlatePhoto ??
      props.photos.some((p) => p.tag === VehiclePhotoTag.PLATE);
    this.status = props.status;
    this.plateVerificationStatus = props.plateVerificationStatus;
    this.plateVerificationNotes = props.plateVerificationNotes;
    this.plateVerifiedAt = props.plateVerifiedAt;
    this.plateVerifiedByUserId = props.plateVerifiedByUserId;
    this.isAssigned = props.isAssigned;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  static assertValidYear(year: number): void {
    const maxYear = new Date().getUTCFullYear() + 1;
    if (!Number.isInteger(year) || year < 1950 || year > maxYear) {
      throw new ValidationDomainException(
        `El año del vehículo debe estar entre 1950 y ${maxYear}.`,
      );
    }
  }
}
