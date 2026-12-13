import { DriverProfile } from '../../../domain/entities/driver-profile.entity';
import { User } from '../../../domain/entities/user.entity';
import { DriverKardexType } from '../../../domain/enums/kardex.enum';
import {
  AffiliateType,
  ExpedidoCode,
  UserRole,
  VerificationStatus,
} from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { AuthGatewayPort } from '../../../domain/ports/auth-gateway.port';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import { CreateDriverKardexEntryInput } from '../../../domain/ports/kardex-repository.port';
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { BolivianCi } from '../../../domain/value-objects/bolivian-ci.vo';
import { Email } from '../../../domain/value-objects/email.vo';
import { PhoneNumber } from '../../../domain/value-objects/phone-number.vo';
import {
  DriverDetailView,
  toDriverProfileView,
  toUserSummaryView,
} from '../auth/auth-views';

export interface UpdateDriverCommand {
  branchId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneCountryCode?: string;
  phone?: string;
  birthDate?: string;
  ciNumber?: string;
  ciComplement?: string | null;
  ciIssuedDept?: ExpedidoCode;
  address?: string;
  affiliateType?: AffiliateType;
  reason?: string;
}

export class UpdateDriverUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly authGateway: AuthGatewayPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
  ) {}

  async execute(
    actor: User,
    driverUserId: string,
    command: UpdateDriverCommand,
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

    let nextBranchId: string | undefined;
    let shouldSyncBranchMetadata = false;
    if (
      command.branchId !== undefined &&
      command.branchId !== existing.profile.branchId
    ) {
      if (!isAdmin) {
        throw new ForbiddenBranchScopeException(
          'Solo el administrador general puede trasladar un conductor a otra sucursal.',
        );
      }
      const targetBranch = await this.branchRepo.findById(command.branchId);
      if (!targetBranch) {
        throw new EntityNotFoundException('Sucursal', command.branchId);
      }
      nextBranchId = targetBranch.id;
      shouldSyncBranchMetadata = true;
    }

    if (command.phoneCountryCode !== undefined && command.phone === undefined) {
      throw new ValidationDomainException(
        'Debes enviar el campo phone junto con phoneCountryCode.',
      );
    }

    let normalizedPhone: string | undefined;
    let shouldSyncAuthPhone = false;
    if (command.phone !== undefined) {
      normalizedPhone = PhoneNumber.parse(
        command.phone,
        command.phoneCountryCode,
      ).e164;
      const userWithPhone = await this.userRepo.findByPhone(normalizedPhone);
      if (userWithPhone && userWithPhone.id !== driverUserId) {
        throw new ConflictDomainException(
          'Ese número de celular ya está registrado en otra cuenta.',
        );
      }
      shouldSyncAuthPhone = normalizedPhone !== existing.user.phone;
    }

    let normalizedEmail: string | undefined;
    let shouldSyncAuthEmail = false;
    if (command.email !== undefined) {
      normalizedEmail = Email.create(command.email).value;
      const userWithEmail = await this.userRepo.findByEmail(normalizedEmail);
      if (userWithEmail && userWithEmail.id !== driverUserId) {
        throw new ConflictDomainException(
          'Ese correo electrónico ya está registrado en otra cuenta.',
        );
      }
      shouldSyncAuthEmail = normalizedEmail !== existing.user.email;
    }

    let parsedBirthDate: Date | undefined;
    if (command.birthDate !== undefined) {
      parsedBirthDate = new Date(command.birthDate);
      DriverProfile.assertAdult(parsedBirthDate);
    }

    const nextCiNumber = command.ciNumber ?? existing.profile.ciNumber;
    const nextCiDept = command.ciIssuedDept ?? existing.profile.ciIssuedDept;
    const nextCiComplement =
      command.ciComplement !== undefined
        ? command.ciComplement
        : existing.profile.ciComplement;

    const ci = BolivianCi.create(nextCiNumber, nextCiDept, nextCiComplement);
    const duplicateCi = await this.driverRepo.findByCi(
      ci.ciNumber,
      ci.ciComplement,
      ci.ciIssuedDept,
    );
    if (duplicateCi && duplicateCi.userId !== driverUserId) {
      throw new ConflictDomainException(
        `Ya existe otro conductor con el CI ${ci.format()}.`,
      );
    }

    const [activeMobile, currentDocs] = await Promise.all([
      this.mobileUnitRepo.findActiveByDriverId(driverUserId),
      this.driverRepo.findCurrentDocuments(driverUserId),
    ]);

    const targetBranchId = nextBranchId ?? existing.profile.branchId;
    const mobileUnitId = activeMobile?.id ?? null;
    const mobileNumber = activeMobile?.mobileNumber ?? null;
    const mobileSuffix = mobileNumber ? ` (móvil #${mobileNumber})` : '';
    const customReason = command.reason?.trim() || null;

    const baseEntry = {
      branchId: targetBranchId,
      mobileUnitId,
      mobileNumber,
      incomingDriverId: driverUserId,
      recordedByUserId: actor.id,
    };

    const kardexEntries: CreateDriverKardexEntryInput[] = [];

    if (normalizedPhone !== undefined && normalizedPhone !== existing.user.phone) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'phone',
        previousValue: existing.user.phone,
        newValue: normalizedPhone,
        reason:
          customReason ??
          `Edición de celular del conductor: ${existing.user.phone} → ${normalizedPhone}${mobileSuffix}`,
      });
    }

    if (normalizedEmail !== undefined && normalizedEmail !== existing.user.email) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'email',
        previousValue: existing.user.email,
        newValue: normalizedEmail,
        reason:
          customReason ??
          `Edición de correo del conductor: ${existing.user.email ?? 'N/A'} → ${normalizedEmail}${mobileSuffix}`,
      });
    }

    const oldBirthDateIso = existing.profile.birthDate
      .toISOString()
      .slice(0, 10);
    const nextBirthDateIso = parsedBirthDate?.toISOString().slice(0, 10);
    if (nextBirthDateIso !== undefined && nextBirthDateIso !== oldBirthDateIso) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'birth_date',
        previousValue: oldBirthDateIso,
        newValue: nextBirthDateIso,
        reason:
          customReason ??
          `Edición de fecha de nacimiento del conductor: ${oldBirthDateIso} → ${nextBirthDateIso}${mobileSuffix}`,
      });
    }

    const trimmedAddress = command.address?.trim();
    if (trimmedAddress !== undefined && trimmedAddress !== existing.profile.address) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'address',
        previousValue: existing.profile.address,
        newValue: trimmedAddress,
        reason:
          customReason ??
          `Edición de dirección del conductor: ${existing.profile.address} → ${trimmedAddress}${mobileSuffix}`,
      });
    }

    if (
      command.affiliateType !== undefined &&
      command.affiliateType !== existing.profile.affiliateType
    ) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'affiliate_type',
        previousValue: existing.profile.affiliateType,
        newValue: command.affiliateType,
        reason:
          customReason ??
          `Edición de tipo de afiliado del conductor: ${existing.profile.affiliateType} → ${command.affiliateType}${mobileSuffix}`,
      });
    }

    const trimmedFirstName = command.firstName?.trim();
    const trimmedLastName = command.lastName?.trim();
    const firstNameChanged =
      trimmedFirstName !== undefined &&
      trimmedFirstName !== existing.user.firstName;
    const lastNameChanged =
      trimmedLastName !== undefined &&
      trimmedLastName !== existing.user.lastName;
    const nameChanged = firstNameChanged || lastNameChanged;

    if (firstNameChanged && trimmedFirstName) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'first_name',
        previousValue: existing.user.firstName,
        newValue: trimmedFirstName,
        reason:
          customReason ??
          `Edición de nombres del conductor: ${existing.user.firstName} → ${trimmedFirstName}${mobileSuffix}`,
      });
    }

    if (lastNameChanged && trimmedLastName) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'last_name',
        previousValue: existing.user.lastName,
        newValue: trimmedLastName,
        reason:
          customReason ??
          `Edición de apellidos del conductor: ${existing.user.lastName} → ${trimmedLastName}${mobileSuffix}`,
      });
    }

    const ciNumberChanged = ci.ciNumber !== existing.profile.ciNumber;
    const ciComplementChanged =
      (ci.ciComplement ?? null) !== (existing.profile.ciComplement ?? null);
    const ciIssuedDeptChanged =
      ci.ciIssuedDept !== existing.profile.ciIssuedDept;
    const ciIdentityChanged = ciNumberChanged || ciComplementChanged;

    const wasApproved =
      existing.profile.verificationStatus === VerificationStatus.APPROVED;
    const wasRejected =
      existing.profile.verificationStatus === VerificationStatus.REJECTED;
    const shouldArchiveCiDocuments = wasApproved && ciIdentityChanged;
    const shouldResetVerificationToPending =
      shouldArchiveCiDocuments ||
      (wasRejected && (ciIdentityChanged || nameChanged));

    if (ciNumberChanged) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'ci_number',
        previousValue: existing.profile.ciNumber,
        newValue: ci.ciNumber,
        previousDocumentId: shouldArchiveCiDocuments
          ? (currentDocs.ciFront?.id ?? null)
          : null,
        reason:
          customReason ??
          `Cambio de número de CI del conductor: ${existing.profile.ciNumber} → ${ci.ciNumber}${mobileSuffix}`,
      });
    }

    if (ciComplementChanged) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'ci_complement',
        previousValue: existing.profile.ciComplement,
        newValue: ci.ciComplement,
        previousDocumentId: shouldArchiveCiDocuments
          ? (currentDocs.ciFront?.id ?? null)
          : null,
        reason:
          customReason ??
          `Cambio de complemento de CI del conductor: ${existing.profile.ciComplement ?? 'Sin complemento'} → ${ci.ciComplement ?? 'Sin complemento'}${mobileSuffix}`,
      });
    }

    if (ciIssuedDeptChanged) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DRIVER_EDIT,
        changedField: 'ci_issued_dept',
        previousValue: existing.profile.ciIssuedDept,
        newValue: ci.ciIssuedDept,
        reason:
          customReason ??
          `Edición de expedido de CI del conductor: ${existing.profile.ciIssuedDept} → ${ci.ciIssuedDept}${mobileSuffix}`,
      });
    }

    if (shouldArchiveCiDocuments && currentDocs.ciBack) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.DOCUMENT_UPDATE,
        changedField: 'ci_back_archived',
        previousValue: currentDocs.ciBack.storagePath,
        newValue: null,
        previousDocumentId: currentDocs.ciBack.id,
        reason: `Foto reverso de CI archivada por cambio de CI del conductor${mobileSuffix}`,
      });
    }

    if (shouldResetVerificationToPending) {
      kardexEntries.push({
        ...baseEntry,
        movementType: DriverKardexType.VERIFICATION_CHANGE,
        changedField: 'verification_status',
        previousValue: existing.profile.verificationStatus,
        newValue: VerificationStatus.PENDING,
        previousDocumentId: shouldArchiveCiDocuments
          ? (currentDocs.ciFront?.id ?? null)
          : null,
        reason: shouldArchiveCiDocuments
          ? `Reinicio de verificación de CI por cambio de número/complemento de CI; fotos anteriores archivadas${mobileSuffix}`
          : `Reinicio de verificación de CI por corrección de datos del conductor; se conservan fotos vigentes para nueva revisión${mobileSuffix}`,
      });
    }

    let authPhoneUpdated = false;
    let authEmailUpdated = false;
    let authMetaUpdated = false;

    try {
      if (shouldSyncAuthPhone && normalizedPhone) {
        await this.authGateway.updateAuthUserPhone(
          driverUserId,
          normalizedPhone,
        );
        authPhoneUpdated = true;
      }
      if (shouldSyncAuthEmail && normalizedEmail) {
        await this.authGateway.updateAuthUserEmail(
          driverUserId,
          normalizedEmail,
        );
        authEmailUpdated = true;
      }
      if (shouldSyncBranchMetadata && nextBranchId) {
        await this.authGateway.updateAuthUserMetadata(driverUserId, {
          role: existing.user.role,
          branchId: nextBranchId,
        });
        authMetaUpdated = true;
      }

      const updatedUser = await this.userRepo.updateByAdmin(driverUserId, {
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
        email: normalizedEmail,
        phone: normalizedPhone,
        branchId: nextBranchId,
      });

      const updatedProfile = await this.driverRepo.update(driverUserId, {
        branchId: nextBranchId,
        birthDate: parsedBirthDate,
        ciNumber: ci.ciNumber,
        ciComplement: ci.ciComplement,
        ciIssuedDept: ci.ciIssuedDept,
        address: trimmedAddress,
        affiliateType: command.affiliateType,
        ...(shouldArchiveCiDocuments
          ? {
              ciFrontPath: null,
              ciBackPath: null,
              verificationStatus: VerificationStatus.PENDING,
              verificationNotes: null,
              archiveCurrentCiDocuments: true,
            }
          : shouldResetVerificationToPending
            ? {
                verificationStatus: VerificationStatus.PENDING,
                verificationNotes: null,
              }
            : {}),
        driverKardexEntries: kardexEntries,
      });

      const [ciFrontUrl, ciBackUrl] = await Promise.all([
        this.mediaStorage.getSignedDriverDocumentUrl(
          updatedProfile.ciFrontPath,
        ),
        this.mediaStorage.getSignedDriverDocumentUrl(updatedProfile.ciBackPath),
      ]);

      return {
        user: toUserSummaryView(updatedUser),
        profile: toDriverProfileView(updatedProfile, ciFrontUrl, ciBackUrl),
      };
    } catch (error) {
      if (authPhoneUpdated) {
        await this.authGateway
          .updateAuthUserPhone(driverUserId, existing.user.phone)
          .catch(() => undefined);
      }
      if (authEmailUpdated && existing.user.email) {
        await this.authGateway
          .updateAuthUserEmail(driverUserId, existing.user.email)
          .catch(() => undefined);
      }
      if (authMetaUpdated) {
        await this.authGateway
          .updateAuthUserMetadata(driverUserId, {
            role: existing.user.role,
            branchId: existing.user.branchId,
          })
          .catch(() => undefined);
      }
      throw error;
    }
  }
}
