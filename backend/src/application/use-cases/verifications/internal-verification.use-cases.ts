import { createHash } from 'node:crypto';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import {
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
import { VerificationStatus } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import {
  CreateDriverKardexEntryInput,
  CreateVehicleKardexEntryInput,
} from '../../../domain/ports/kardex-repository.port';
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';

export function computePlateSnapshotHash(
  plate: string,
  platePhotoId: string,
): string {
  return createHash('sha256')
    .update(`${plate.trim().toUpperCase()}|${platePhotoId}`)
    .digest('hex')
    .slice(0, 24);
}

export function computeDriverCiSnapshotHash(input: {
  ciNumber: string;
  ciComplement: string | null;
  firstName: string;
  lastName: string;
  ciFrontPath: string | null;
  ciBackPath: string | null;
}): string {
  const payload = [
    input.ciNumber.trim(),
    (input.ciComplement ?? '').trim().toUpperCase(),
    input.firstName.trim(),
    input.lastName.trim(),
    input.ciFrontPath ?? '',
    input.ciBackPath ?? '',
  ].join('|');
  return createHash('sha256').update(payload).digest('hex').slice(0, 24);
}

export interface PendingPlateVerificationItem {
  vehicleId: string;
  branchId: string;
  expectedPlate: string;
  platePhotoId: string;
  platePhotoUrl: string;
  snapshotHash: string;
}

export interface PendingDriverCiVerificationItem {
  driverId: string;
  branchId: string;
  expectedCiNumber: string;
  expectedCiComplement: string | null;
  expectedFullName: string;
  ciFrontUrl: string;
  ciBackUrl: string;
  snapshotHash: string;
}

export interface RecordPlateOcrResultInput {
  snapshotHash: string;
  status: VerificationStatus.APPROVED | VerificationStatus.REJECTED;
  notes: string;
  detectedPlate?: string | null;
  confidence?: number | null;
}

export interface RecordDriverCiOcrResultInput {
  snapshotHash: string;
  status: VerificationStatus.APPROVED | VerificationStatus.REJECTED;
  notes: string;
  detectedCiNumber?: string | null;
  detectedCiComplement?: string | null;
  detectedFullName?: string | null;
  ciExpiresAt?: string | null;
  confidence?: number | null;
  ciFormat?: string | null;
}

export class ListPendingPlateVerificationsUseCase {
  constructor(private readonly vehicleRepo: VehicleRepositoryPort) {}

  async execute(
    limit = 15,
  ): Promise<{ items: PendingPlateVerificationItem[]; count: number }> {
    const safeLimit = Math.max(1, Math.min(limit, 50));
    const vehicles =
      await this.vehicleRepo.findPendingPlateVerifications(safeLimit);

    const items: PendingPlateVerificationItem[] = [];
    for (const v of vehicles) {
      const platePhoto = v.photos.find((p) => p.tag === VehiclePhotoTag.PLATE);
      if (!platePhoto) continue;
      items.push({
        vehicleId: v.id,
        branchId: v.branchId,
        expectedPlate: v.plate,
        platePhotoId: platePhoto.id,
        platePhotoUrl: platePhoto.photoUrl,
        snapshotHash: computePlateSnapshotHash(v.plate, platePhoto.id),
      });
    }

    return { items, count: items.length };
  }
}

export class ListPendingDriverCiVerificationsUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
  ) {}

  async execute(
    limit = 15,
  ): Promise<{ items: PendingDriverCiVerificationItem[]; count: number }> {
    const safeLimit = Math.max(1, Math.min(limit, 50));
    const drivers = await this.driverRepo.findPendingCiVerifications(safeLimit);

    const items: PendingDriverCiVerificationItem[] = [];
    for (const entry of drivers) {
      if (!entry.profile.ciFrontPath || !entry.profile.ciBackPath) {
        continue;
      }
      const [ciFrontUrl, ciBackUrl] = await Promise.all([
        this.mediaStorage.getSignedDriverDocumentUrl(entry.profile.ciFrontPath),
        this.mediaStorage.getSignedDriverDocumentUrl(entry.profile.ciBackPath),
      ]);
      if (!ciFrontUrl || !ciBackUrl) {
        continue;
      }
      items.push({
        driverId: entry.user.id,
        branchId: entry.profile.branchId,
        expectedCiNumber: entry.profile.ciNumber,
        expectedCiComplement: entry.profile.ciComplement,
        expectedFullName: entry.user.fullName,
        ciFrontUrl,
        ciBackUrl,
        snapshotHash: computeDriverCiSnapshotHash({
          ciNumber: entry.profile.ciNumber,
          ciComplement: entry.profile.ciComplement,
          firstName: entry.user.firstName,
          lastName: entry.user.lastName,
          ciFrontPath: entry.profile.ciFrontPath,
          ciBackPath: entry.profile.ciBackPath,
        }),
      });
    }

    return { items, count: items.length };
  }
}

export class RecordPlateVerificationResultUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    vehicleId: string,
    input: RecordPlateOcrResultInput,
  ): Promise<{
    vehicleId: string;
    plateVerificationStatus: VerificationStatus;
    plateVerificationNotes: string | null;
  }> {
    const existing = await this.vehicleRepo.findById(vehicleId);
    if (!existing) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const currentPlatePhoto = existing.photos.find(
      (p) => p.tag === VehiclePhotoTag.PLATE,
    );

    if (existing.plateVerificationStatus !== VerificationStatus.PENDING) {
      throw new ConflictDomainException(
        `El vehículo ya no se encuentra en estado PENDING (estado actual: ${existing.plateVerificationStatus}); resultado OCR descartado.`,
      );
    }

    if (!currentPlatePhoto) {
      throw new ConflictDomainException(
        'La foto de placa vigente cambió o fue removida durante el procesamiento; resultado OCR descartado.',
      );
    }

    const currentSnapshotHash = computePlateSnapshotHash(
      existing.plate,
      currentPlatePhoto.id,
    );
    if (currentSnapshotHash !== input.snapshotHash.trim()) {
      throw new ConflictDomainException(
        'La placa o la foto de placa fueron modificadas durante el procesamiento; resultado OCR descartado para reevaluar con los datos vigentes.',
      );
    }

    const trimmedNotes = input.notes.trim() || null;
    const activeMobile =
      await this.mobileUnitRepo.findActiveByVehicleId(vehicleId);
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';

    const baseReason = `Verificación automática OCR de placa: ${existing.plateVerificationStatus} → ${input.status}${mobileSuffix}`;
    const kardexEntries: CreateVehicleKardexEntryInput[] = [
      {
        branchId: existing.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: VehicleKardexType.PLATE_VERIFICATION_CHANGE,
        primaryVehicleId: existing.id,
        changedField: 'plate_verification_status',
        previousValue: existing.plateVerificationStatus,
        newValue: input.status,
        newPhotoId: currentPlatePhoto.id,
        reason: trimmedNotes ? `${baseReason} — ${trimmedNotes}` : baseReason,
        recordedByUserId: null,
      },
    ];

    const updated = await this.vehicleRepo.update(vehicleId, {
      plateVerificationStatus: input.status,
      plateVerificationNotes: trimmedNotes,
      plateVerifiedAt:
        input.status === VerificationStatus.APPROVED ? new Date() : null,
      plateVerifiedByUserId: null,
      vehicleKardexEntries: kardexEntries,
    });

    return {
      vehicleId: updated.id,
      plateVerificationStatus: updated.plateVerificationStatus,
      plateVerificationNotes: updated.plateVerificationNotes,
    };
  }
}

export class RecordDriverCiVerificationResultUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    driverUserId: string,
    input: RecordDriverCiOcrResultInput,
  ): Promise<{
    driverId: string;
    verificationStatus: VerificationStatus;
    verificationNotes: string | null;
    ciExpiresAt: string | null;
  }> {
    const existing = await this.driverRepo.findByUserId(driverUserId);
    if (!existing) {
      throw new EntityNotFoundException('Conductor', driverUserId);
    }

    if (existing.profile.verificationStatus !== VerificationStatus.PENDING) {
      throw new ConflictDomainException(
        `El conductor ya no se encuentra en estado PENDING (estado actual: ${existing.profile.verificationStatus}); resultado OCR descartado.`,
      );
    }

    if (!existing.profile.ciFrontPath || !existing.profile.ciBackPath) {
      throw new ConflictDomainException(
        'Las fotos de CI vigentes fueron modificadas o removidas durante el procesamiento; resultado OCR descartado.',
      );
    }

    const currentSnapshotHash = computeDriverCiSnapshotHash({
      ciNumber: existing.profile.ciNumber,
      ciComplement: existing.profile.ciComplement,
      firstName: existing.user.firstName,
      lastName: existing.user.lastName,
      ciFrontPath: existing.profile.ciFrontPath,
      ciBackPath: existing.profile.ciBackPath,
    });
    if (currentSnapshotHash !== input.snapshotHash.trim()) {
      throw new ConflictDomainException(
        'Los datos o fotos del CI del conductor fueron modificados durante el procesamiento; resultado OCR descartado para reevaluar con los datos vigentes.',
      );
    }

    let parsedExpiresAt: Date | null | undefined = undefined;
    if (input.ciExpiresAt !== undefined) {
      if (input.ciExpiresAt === null || input.ciExpiresAt === '') {
        parsedExpiresAt = null;
      } else {
        const d = new Date(`${input.ciExpiresAt}T00:00:00.000Z`);
        if (Number.isNaN(d.getTime())) {
          throw new ValidationDomainException(
            'El campo ciExpiresAt debe tener formato válido YYYY-MM-DD.',
          );
        }
        parsedExpiresAt = d;
      }
    }

    const [activeMobile, currentDocs] = await Promise.all([
      this.mobileUnitRepo.findActiveByDriverId(driverUserId),
      this.driverRepo.findCurrentDocuments(driverUserId),
    ]);

    const trimmedNotes = input.notes.trim() || null;
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';

    const baseReason = `Verificación automática OCR de CI: ${existing.profile.verificationStatus} → ${input.status}${mobileSuffix}`;
    const kardexEntries: CreateDriverKardexEntryInput[] = [
      {
        branchId: existing.profile.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: DriverKardexType.VERIFICATION_CHANGE,
        incomingDriverId: driverUserId,
        changedField: 'verification_status',
        previousValue: existing.profile.verificationStatus,
        newValue: input.status,
        newDocumentId: currentDocs.ciFront?.id ?? null,
        reason: trimmedNotes ? `${baseReason} — ${trimmedNotes}` : baseReason,
        recordedByUserId: null,
      },
    ];

    const updatedProfile = await this.driverRepo.updateVerification(
      driverUserId,
      input.status,
      trimmedNotes,
      kardexEntries,
      parsedExpiresAt,
    );

    return {
      driverId: driverUserId,
      verificationStatus: updatedProfile.verificationStatus,
      verificationNotes: updatedProfile.verificationNotes,
      ciExpiresAt: updatedProfile.ciExpiresAt
        ? updatedProfile.ciExpiresAt.toISOString().slice(0, 10)
        : null,
    };
  }
}
