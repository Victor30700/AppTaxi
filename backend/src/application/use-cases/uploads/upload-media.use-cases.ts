import { User } from '../../../domain/entities/user.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import { ImageOptimizerPort } from '../../../domain/ports/image-optimizer.port';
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
    private readonly mediaStorage: MediaStoragePort,
    private readonly imageOptimizer: ImageOptimizerPort,
  ) {}

  async execute(
    actor: User,
    driverUserId: string,
    side: 'ci-front' | 'ci-back',
    file: UploadFileInput,
  ): Promise<{ path: string; signedUrl: string | null }> {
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

    const previousPath =
      side === 'ci-front'
        ? driver.profile.ciFrontPath
        : driver.profile.ciBackPath;
    const optimized = await this.imageOptimizer.optimize(file, 'DOCUMENT_OCR');
    const path = await this.mediaStorage.uploadDriverDocument(
      driver.profile.branchId,
      driverUserId,
      side,
      optimized,
    );

    try {
      await this.driverRepo.updateDocumentPaths(
        driverUserId,
        side === 'ci-front' ? { ciFrontPath: path } : { ciBackPath: path },
      );
    } catch (error) {
      await this.mediaStorage.deleteDriverDocument(path);
      throw error;
    }

    if (previousPath && previousPath !== path) {
      await this.mediaStorage.deleteDriverDocument(previousPath);
    }

    const signedUrl = await this.mediaStorage.getSignedDriverDocumentUrl(path);
    return { path, signedUrl };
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
  ): Promise<{ tag: VehiclePhotoTag; photoUrl: string }> {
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

    const previousTagPhotoUrl =
      vehicle.photos.find((photo) => photo.tag === tag)?.photoUrl ?? null;
    const preset = tag === VehiclePhotoTag.PLATE ? 'DOCUMENT_OCR' : 'VEHICLE';
    const optimized = await this.imageOptimizer.optimize(file, preset);
    const photoUrl = await this.mediaStorage.uploadVehiclePhoto(
      vehicle.branchId,
      vehicleId,
      tag,
      optimized,
    );

    try {
      await this.vehicleRepo.upsertPhoto(
        vehicleId,
        tag,
        photoUrl,
        previousTagPhotoUrl,
      );
    } catch (error) {
      await this.mediaStorage.deleteVehiclePhotoByUrl(photoUrl);
      throw error;
    }

    if (previousTagPhotoUrl && previousTagPhotoUrl !== photoUrl) {
      await this.mediaStorage.deleteVehiclePhotoByUrl(previousTagPhotoUrl);
    }

    return { tag, photoUrl };
  }
}
