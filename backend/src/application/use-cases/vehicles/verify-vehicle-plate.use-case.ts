import { User } from '../../../domain/entities/user.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import {
  UserRole,
  VerificationStatus,
} from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { CreateVehicleKardexEntryInput } from '../../../domain/ports/kardex-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import { toVehicleView, VehicleView } from './vehicle-views';

export class VerifyVehiclePlateUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    vehicleId: string,
    status: VerificationStatus,
    notes?: string | null,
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

    const currentPlatePhoto = existing.photos.find(
      (p) => p.tag === VehiclePhotoTag.PLATE,
    );
    if (status === VerificationStatus.APPROVED && !currentPlatePhoto) {
      throw new ValidationDomainException(
        'No se puede aprobar la verificación de placa porque el vehículo no tiene una foto de placa vigente cargada.',
      );
    }

    const trimmedNotes = notes?.trim() || null;
    const activeMobile =
      await this.mobileUnitRepo.findActiveByVehicleId(vehicleId);
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';

    const kardexEntries: CreateVehicleKardexEntryInput[] = [];
    if (status !== existing.plateVerificationStatus || trimmedNotes) {
      const baseReason = `Cambio de estado de verificación de placa: ${existing.plateVerificationStatus} → ${status}${mobileSuffix}`;
      kardexEntries.push({
        branchId: existing.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: VehicleKardexType.PLATE_VERIFICATION_CHANGE,
        primaryVehicleId: existing.id,
        changedField: 'plate_verification_status',
        previousValue: existing.plateVerificationStatus,
        newValue: status,
        newPhotoId: currentPlatePhoto?.id ?? null,
        reason: trimmedNotes ? `${baseReason} — ${trimmedNotes}` : baseReason,
        recordedByUserId: actor.id,
      });
    }

    const updated = await this.vehicleRepo.update(vehicleId, {
      plateVerificationStatus: status,
      plateVerificationNotes: trimmedNotes,
      plateVerifiedAt:
        status === VerificationStatus.APPROVED ? new Date() : null,
      plateVerifiedByUserId:
        status === VerificationStatus.APPROVED ? actor.id : null,
      vehicleKardexEntries: kardexEntries,
    });

    return toVehicleView(updated);
  }
}
