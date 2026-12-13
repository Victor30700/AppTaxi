import { User } from '../../../domain/entities/user.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import {
  DriverDocumentType,
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
import {
  UserRole,
  VerificationStatus,
} from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import { ImageOptimizerPort } from '../../../domain/ports/image-optimizer.port';
import {
  CreateDriverKardexEntryInput,
  CreateVehicleKardexEntryInput,
} from '../../../domain/ports/kardex-repository.port';
import {
  MediaStoragePort,
  UploadFileInput,
} from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function validateImage(file: UploadFileInput): void {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimeType)) {
    throw new ValidationDomainException(
      'Formato de imagen no permitido. Usa JPEG, PNG o WEBP.',
    );
  }
  if (file.buffer.byteLength === 0 || file.buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new ValidationDomainException(
      'La imagen debe pesar entre 1 byte y 5 MB.',
    );
  }
}

export class UploadProfileAvatarUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly imageOptimizer: ImageOptimizerPort,
  ) {}

  async execute(
    actor: User,
    targetUserId: string,
    file: UploadFileInput,
  ): Promise<{ avatarUrl: string }> {
    validateImage(file);

    const target = await this.userRepo.findById(targetUserId);
    if (!target) {
      throw new EntityNotFoundException('Usuario', targetUserId);
    }

    const isSelf = actor.id === targetUserId;
    const isGlobalAdmin = actor.role === UserRole.ADMIN;
    const isBranchAdminOfDriver =
      actor.role === UserRole.BRANCH_ADMIN &&
      target.role === UserRole.DRIVER &&
      target.branchId === actor.branchId;

    if (!isSelf && !isGlobalAdmin && !isBranchAdminOfDriver) {
      throw new ForbiddenBranchScopeException();
    }

    const previousAvatarUrl = target.avatarUrl;
    const optimized = await this.imageOptimizer.optimize(file, 'AVATAR');
    const avatarUrl = await this.mediaStorage.uploadAvatar(
      targetUserId,
      optimized,
    );

    try {
      await this.userRepo.updateOwnProfile(targetUserId, { avatarUrl });
    } catch (error) {
      await this.mediaStorage.deleteAvatarByUrl(avatarUrl);
      throw error;
    }

    if (previousAvatarUrl && previousAvatarUrl !== avatarUrl) {
      await this.mediaStorage.deleteAvatarByUrl(previousAvatarUrl);
    }

    return { avatarUrl };
  }
}

export class UploadDriverDocumentUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly imageOptimizer: ImageOptimizerPort,
  ) {}

  async execute(
    actor: User,
    driverUserId: string,
    side: 'ci-front' | 'ci-back',
    file: UploadFileInput,
  ): Promise<{ documentId: string; path: string; signedUrl: string | null }> {
    validateImage(file);

    const driver = await this.driverRepo.findByUserId(driverUserId);
    if (!driver) {
      throw new EntityNotFoundException('Conductor', driverUserId);
    }

    const isSelf = actor.id === driverUserId;
    const isGlobalAdmin = actor.role === UserRole.ADMIN;
    const isBranchAdminOfDriver =
      actor.role === UserRole.BRANCH_ADMIN &&
      driver.profile.branchId === actor.branchId;

    if (!isSelf && !isGlobalAdmin && !isBranchAdminOfDriver) {
      throw new ForbiddenBranchScopeException();
    }

    const documentType =
      side === 'ci-front'
        ? DriverDocumentType.CI_FRONT
        : DriverDocumentType.CI_BACK;

    const [currentDocs, activeMobile] = await Promise.all([
      this.driverRepo.findCurrentDocuments(driverUserId),
      this.mobileUnitRepo.findActiveByDriverId(driverUserId),
    ]);

    const previousDoc =
      side === 'ci-front' ? currentDocs.ciFront : currentDocs.ciBack;
    const previousPath =
      previousDoc?.storagePath ??
      (side === 'ci-front'
        ? driver.profile.ciFrontPath
        : driver.profile.ciBackPath);

    const optimized = await this.imageOptimizer.optimize(file, 'DOCUMENT_OCR');
    const path = await this.mediaStorage.uploadDriverDocument(
      driver.profile.branchId,
      driverUserId,
      side,
      optimized,
    );

    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';
    const isFront = side === 'ci-front';

    const kardexEntries: CreateDriverKardexEntryInput[] = [
      {
        branchId: driver.profile.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: DriverKardexType.DOCUMENT_UPDATE,
        incomingDriverId: driverUserId,
        changedField: isFront ? 'ci_front_photo' : 'ci_back_photo',
        previousValue: previousPath,
        newValue: path,
        previousDocumentId: previousDoc?.id ?? null,
        reason: isFront
          ? previousPath
            ? `Actualización de foto anverso de CI del conductor${mobileSuffix}`
            : `Carga inicial de foto anverso de CI del conductor${mobileSuffix}`
          : previousPath
            ? `Actualización de foto reverso de CI del conductor${mobileSuffix}`
            : `Carga inicial de foto reverso de CI del conductor${mobileSuffix}`,
        recordedByUserId: actor.id,
      },
    ];

    if (driver.profile.verificationStatus !== VerificationStatus.PENDING) {
      kardexEntries.push({
        branchId: driver.profile.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: DriverKardexType.VERIFICATION_CHANGE,
        incomingDriverId: driverUserId,
        changedField: 'verification_status',
        previousValue: driver.profile.verificationStatus,
        newValue: VerificationStatus.PENDING,
        previousDocumentId: previousDoc?.id ?? null,
        reason: `Reinicio de verificación de CI por carga de nueva foto de carnet${mobileSuffix}`,
        recordedByUserId: actor.id,
      });
    }

    let documentId: string;
    try {
      const result = await this.driverRepo.upsertCiDocument(
        driverUserId,
        documentType,
        path,
        {
          resetVerification: true,
          kardexEntries,
        },
      );
      documentId = result.documentId;
    } catch (error) {
      await this.mediaStorage.deleteDriverDocument(path);
      throw error;
    }

    const signedUrl = await this.mediaStorage.getSignedDriverDocumentUrl(path);
    return { documentId, path, signedUrl };
  }
}

export class UploadVehiclePhotoUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly imageOptimizer: ImageOptimizerPort,
  ) {}

  async execute(
    actor: User,
    vehicleId: string,
    tag: VehiclePhotoTag,
    file: UploadFileInput,
  ): Promise<{ photoId: string; tag: VehiclePhotoTag; photoUrl: string }> {
    validateImage(file);

    const vehicle = await this.vehicleRepo.findById(vehicleId);
    if (!vehicle) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const isGlobalAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      vehicle.branchId === actor.branchId;

    let isAssignedDriver = false;
    if (actor.role === UserRole.DRIVER) {
      const activeMobile = await this.mobileUnitRepo.findActiveByDriverId(
        actor.id,
      );
      isAssignedDriver = activeMobile?.vehicleId === vehicleId;
    }

    if (!isGlobalAdmin && !isSameBranchAdmin && !isAssignedDriver) {
      throw new ForbiddenBranchScopeException(
        actor.role === UserRole.DRIVER
          ? 'Solo puedes subir fotos del vehículo asignado a tu móvil activo.'
          : undefined,
      );
    }

    const previousTagPhoto =
      vehicle.photos.find((photo) => photo.tag === tag) ?? null;
    const previousTagPhotoUrl = previousTagPhoto?.photoUrl ?? null;
    const isArchivalTag =
      tag === VehiclePhotoTag.PLATE || tag === VehiclePhotoTag.FRONT;

    const preset = tag === VehiclePhotoTag.PLATE ? 'DOCUMENT_OCR' : 'VEHICLE';
    const optimized = await this.imageOptimizer.optimize(file, preset);
    const photoUrl = await this.mediaStorage.uploadVehiclePhoto(
      vehicle.branchId,
      vehicleId,
      tag,
      optimized,
    );

    const kardexEntries: CreateVehicleKardexEntryInput[] = [];
    if (isArchivalTag) {
      const activeMobile =
        await this.mobileUnitRepo.findActiveByVehicleId(vehicleId);
      const mobileUnitId = activeMobile?.id ?? null;
      const mobileNumber = activeMobile?.mobileNumber ?? null;
      const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';

      const isPlate = tag === VehiclePhotoTag.PLATE;
      kardexEntries.push({
        branchId: vehicle.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: VehicleKardexType.PHOTO_UPDATE,
        primaryVehicleId: vehicle.id,
        changedField: isPlate ? 'plate_photo' : 'front_photo',
        previousValue: previousTagPhotoUrl,
        newValue: photoUrl,
        previousPhotoId: previousTagPhoto?.id ?? null,
        reason: isPlate
          ? previousTagPhoto
            ? `Actualización de foto de placa del vehículo${mobileSuffix}`
            : `Carga inicial de foto de placa del vehículo${mobileSuffix}`
          : previousTagPhoto
            ? `Actualización de foto frontal del vehículo${mobileSuffix}`
            : `Carga inicial de foto frontal del vehículo${mobileSuffix}`,
        recordedByUserId: actor.id,
      });

      if (
        isPlate &&
        vehicle.plateVerificationStatus !== VerificationStatus.PENDING
      ) {
        kardexEntries.push({
          branchId: vehicle.branchId,
          mobileUnitId,
          mobileNumber,
          movementType: VehicleKardexType.PLATE_VERIFICATION_CHANGE,
          primaryVehicleId: vehicle.id,
          changedField: 'plate_verification_status',
          previousValue: vehicle.plateVerificationStatus,
          newValue: VerificationStatus.PENDING,
          previousPhotoId: previousTagPhoto?.id ?? null,
          reason: `Reinicio de verificación de placa por carga de nueva foto de placa${mobileSuffix}`,
          recordedByUserId: actor.id,
        });
      }
    }

    let photoId: string;
    try {
      const result = await this.vehicleRepo.upsertPhoto(
        vehicleId,
        tag,
        photoUrl,
        {
          previousTagPhotoUrl,
          archivePrevious: isArchivalTag,
          resetPlateVerification: tag === VehiclePhotoTag.PLATE,
          kardexEntries,
        },
      );
      photoId = result.photoId;
    } catch (error) {
      await this.mediaStorage.deleteVehiclePhotoByUrl(photoUrl);
      throw error;
    }

    if (!isArchivalTag && previousTagPhotoUrl && previousTagPhotoUrl !== photoUrl) {
      await this.mediaStorage.deleteVehiclePhotoByUrl(previousTagPhotoUrl);
    }

    return { photoId, tag, photoUrl };
  }
}
