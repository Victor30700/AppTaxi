import { User } from '../../../domain/entities/user.entity';
import { DriverKardexType } from '../../../domain/enums/kardex.enum';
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
import { CreateDriverKardexEntryInput } from '../../../domain/ports/kardex-repository.port';
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import {
  DriverDetailView,
  toDriverProfileView,
  toUserSummaryView,
} from '../auth/auth-views';

export class VerifyDriverUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    driverUserId: string,
    status: VerificationStatus,
    notes?: string | null,
  ): Promise<DriverDetailView> {
    const existing = await this.driverRepo.findByUserId(driverUserId);
    if (!existing) {
      throw new EntityNotFoundException('Conductor', driverUserId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.profile.branchId === actor.branchId;

    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    if (
      status === VerificationStatus.APPROVED &&
      !existing.profile.ciFrontPath
    ) {
      throw new ValidationDomainException(
        'No se puede aprobar la verificación del conductor porque no tiene una foto de carnet (anverso) vigente cargada.',
      );
    }

    const [activeMobile, currentDocs] = await Promise.all([
      this.mobileUnitRepo.findActiveByDriverId(driverUserId),
      this.driverRepo.findCurrentDocuments(driverUserId),
    ]);

    const trimmedNotes = notes?.trim() || null;
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';

    const kardexEntries: CreateDriverKardexEntryInput[] = [];
    if (status !== existing.profile.verificationStatus || trimmedNotes) {
      const baseReason = `Cambio de estado de verificación de CI: ${existing.profile.verificationStatus} → ${status}${mobileSuffix}`;
      kardexEntries.push({
        branchId: existing.profile.branchId,
        mobileUnitId,
        mobileNumber,
        movementType: DriverKardexType.VERIFICATION_CHANGE,
        incomingDriverId: driverUserId,
        changedField: 'verification_status',
        previousValue: existing.profile.verificationStatus,
        newValue: status,
        newDocumentId: currentDocs.ciFront?.id ?? null,
        reason: trimmedNotes ? `${baseReason} — ${trimmedNotes}` : baseReason,
        recordedByUserId: actor.id,
      });
    }

    const updatedProfile = await this.driverRepo.updateVerification(
      driverUserId,
      status,
      trimmedNotes,
      kardexEntries,
    );

    const [ciFrontUrl, ciBackUrl] = await Promise.all([
      this.mediaStorage.getSignedDriverDocumentUrl(updatedProfile.ciFrontPath),
      this.mediaStorage.getSignedDriverDocumentUrl(updatedProfile.ciBackPath),
    ]);

    return {
      user: toUserSummaryView(existing.user),
      profile: toDriverProfileView(updatedProfile, ciFrontUrl, ciBackUrl),
    };
  }
}
