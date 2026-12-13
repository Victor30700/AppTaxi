import { User } from '../../../domain/entities/user.entity';
import { Vehicle } from '../../../domain/entities/vehicle.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import {
  UserRole,
  VerificationStatus,
} from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
} from '../../../domain/exceptions/domain.exception';
import { CreateVehicleKardexEntryInput } from '../../../domain/ports/kardex-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { VehicleCatalogRepositoryPort } from '../../../domain/ports/vehicle-catalog-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import {
  normalizeVehiclePlate,
  plateComparisonKey,
} from '../../../domain/value-objects/vehicle-plate.vo';
import { toVehicleView, VehicleView } from './vehicle-views';

export interface UpdateVehicleCommand {
  modelId?: string;
  plate?: string;
  year?: number;
  color?: string;
  status?: VehicleStatus;
  reason?: string;
}

export class UpdateVehicleUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly catalogRepo: VehicleCatalogRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    vehicleId: string,
    command: UpdateVehicleCommand,
  ): Promise<VehicleView> {
    const existing = await this.vehicleRepo.findById(vehicleId);
    if (!existing) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId === actor.branchId;

    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    let derivedBrandId: string | undefined;
    let nextBrandName = existing.brandName;
    let nextModelName = existing.modelName;
    if (command.modelId !== undefined) {
      const model = await this.catalogRepo.findModelById(command.modelId);
      if (!model) {
        throw new EntityNotFoundException('Modelo de vehículo', command.modelId);
      }
      derivedBrandId = model.brandId;
      nextModelName = model.name;
      if (model.brandId !== existing.brandId) {
        const brand = await this.catalogRepo.findBrandById(model.brandId);
        nextBrandName = brand?.name ?? model.brandName ?? existing.brandName;
      }
    }

    if (command.year !== undefined) {
      Vehicle.assertValidYear(command.year);
    }

    let normalizedPlate: string | undefined;
    if (command.plate !== undefined) {
      normalizedPlate = normalizeVehiclePlate(command.plate);
      const duplicate = await this.vehicleRepo.findByNormalizedPlate(
        plateComparisonKey(normalizedPlate),
      );
      if (duplicate && duplicate.id !== vehicleId) {
        throw new ConflictDomainException(
          `Ya existe otro vehículo registrado con la placa ${normalizedPlate}.`,
        );
      }
    }

    const activeMobile = await this.mobileUnitRepo.findActiveByVehicleId(vehicleId);
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';
    const customReason = command.reason?.trim() || null;

    const kardexEntries: CreateVehicleKardexEntryInput[] = [];
    const baseEntry = {
      branchId: existing.branchId,
      mobileUnitId,
      mobileNumber,
      primaryVehicleId: existing.id,
      recordedByUserId: actor.id,
    };

    if (derivedBrandId !== undefined && derivedBrandId !== existing.brandId) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'brand',
        previousValue: existing.brandName,
        newValue: nextBrandName,
        reason:
          customReason ??
          `Edición de marca del vehículo: ${existing.brandName} → ${nextBrandName}${mobileSuffix}`,
      });
    }

    if (command.modelId !== undefined && command.modelId !== existing.modelId) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'model',
        previousValue: existing.modelName,
        newValue: nextModelName,
        reason:
          customReason ??
          `Edición de modelo del vehículo: ${existing.modelName} → ${nextModelName}${mobileSuffix}`,
      });
    }

    const plateChanged =
      normalizedPlate !== undefined && normalizedPlate !== existing.plate;
    const wasApproved =
      existing.plateVerificationStatus === VerificationStatus.APPROVED;
    const shouldArchivePlatePhoto = plateChanged && wasApproved;
    const currentPlatePhoto = existing.photos.find(
      (p) => p.tag === VehiclePhotoTag.PLATE,
    );

    if (plateChanged && normalizedPlate) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'plate',
        previousValue: existing.plate,
        newValue: normalizedPlate,
        previousPhotoId: shouldArchivePlatePhoto
          ? (currentPlatePhoto?.id ?? null)
          : null,
        reason:
          customReason ??
          `Cambio de placa del vehículo: ${existing.plate} → ${normalizedPlate}${mobileSuffix}`,
      });

      if (existing.plateVerificationStatus !== VerificationStatus.PENDING) {
        kardexEntries.push({
          ...baseEntry,
          movementType: VehicleKardexType.PLATE_VERIFICATION_CHANGE,
          changedField: 'plate_verification_status',
          previousValue: existing.plateVerificationStatus,
          newValue: VerificationStatus.PENDING,
          previousPhotoId: shouldArchivePlatePhoto
            ? (currentPlatePhoto?.id ?? null)
            : null,
          reason: shouldArchivePlatePhoto
            ? `Reinicio de verificación de placa por cambio de placa (${existing.plate} → ${normalizedPlate}); foto anterior archivada${mobileSuffix}`
            : `Reinicio de verificación de placa por corrección de placa (${existing.plate} → ${normalizedPlate}); se conserva foto vigente para nueva revisión${mobileSuffix}`,
        });
      }
    }

    if (command.year !== undefined && command.year !== existing.year) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'year',
        previousValue: String(existing.year),
        newValue: String(command.year),
        reason:
          customReason ??
          `Edición de año del vehículo: ${existing.year} → ${command.year}${mobileSuffix}`,
      });
    }

    const trimmedColor = command.color?.trim();
    if (trimmedColor !== undefined && trimmedColor !== existing.color) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'color',
        previousValue: existing.color,
        newValue: trimmedColor,
        reason:
          customReason ??
          `Edición de color del vehículo: ${existing.color} → ${trimmedColor}${mobileSuffix}`,
      });
    }

    if (command.status !== undefined && command.status !== existing.status) {
      kardexEntries.push({
        ...baseEntry,
        movementType: VehicleKardexType.VEHICLE_EDIT,
        changedField: 'status',
        previousValue: existing.status,
        newValue: command.status,
        reason:
          customReason ??
          `Edición de estado operativo del vehículo: ${existing.status} → ${command.status}${mobileSuffix}`,
      });
    }

    const updated = await this.vehicleRepo.update(vehicleId, {
      brandId: derivedBrandId,
      modelId: command.modelId,
      plate: normalizedPlate,
      year: command.year,
      color: trimmedColor,
      status: command.status,
      ...(plateChanged
        ? {
            plateVerificationStatus: VerificationStatus.PENDING,
            plateVerificationNotes: null,
            plateVerifiedAt: null,
            plateVerifiedByUserId: null,
            archiveCurrentPlatePhoto: shouldArchivePlatePhoto,
          }
        : {}),
      vehicleKardexEntries: kardexEntries,
    });

    return toVehicleView(updated);
  }
}
