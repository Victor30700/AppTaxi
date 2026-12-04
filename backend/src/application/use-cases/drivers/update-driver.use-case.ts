import { DriverProfile } from '../../../domain/entities/driver-profile.entity';
import { User } from '../../../domain/entities/user.entity';
import {
  AffiliateType,
  ExpedidoCode,
  UserRole,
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
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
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
}

export class UpdateDriverUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
    private readonly authGateway: AuthGatewayPort,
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
    if (command.branchId !== undefined && command.branchId !== existing.profile.branchId) {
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

    let authPhoneUpdated = false;
    let authEmailUpdated = false;
    let authMetaUpdated = false;

    try {
      if (shouldSyncAuthPhone && normalizedPhone) {
        await this.authGateway.updateAuthUserPhone(driverUserId, normalizedPhone);
        authPhoneUpdated = true;
      }
      if (shouldSyncAuthEmail && normalizedEmail) {
        await this.authGateway.updateAuthUserEmail(driverUserId, normalizedEmail);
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
        firstName: command.firstName?.trim(),
        lastName: command.lastName?.trim(),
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
        address: command.address?.trim(),
        affiliateType: command.affiliateType,
      });

      const [ciFrontUrl, ciBackUrl] = await Promise.all([
        this.mediaStorage.getSignedDriverDocumentUrl(updatedProfile.ciFrontPath),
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
