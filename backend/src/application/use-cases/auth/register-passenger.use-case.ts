import {
  PaymentMethod,
  UserRole,
  UserStatus,
} from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  UnauthorizedDomainException,
} from '../../../domain/exceptions/domain.exception';
import { AuthGatewayPort } from '../../../domain/ports/auth-gateway.port';
import { PassengerProfileRepositoryPort } from '../../../domain/ports/passenger-profile-repository.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { Email } from '../../../domain/value-objects/email.vo';
import { Password } from '../../../domain/value-objects/password.vo';
import { PhoneNumber } from '../../../domain/value-objects/phone-number.vo';
import {
  AuthenticatedSessionView,
  toPassengerProfileView,
  toUserSummaryView,
} from './auth-views';

export interface RegisterPassengerCommand {
  firstName: string;
  lastName: string;
  phoneCountryCode?: string;
  phone: string;
  email?: string | null;
  password: string;
  defaultPaymentMethod?: PaymentMethod;
  emergencyContactName?: string | null;
  emergencyContactPhoneCountryCode?: string | null;
  emergencyContactPhone?: string | null;
}

export class RegisterPassengerUseCase {
  constructor(
    private readonly authGateway: AuthGatewayPort,
    private readonly userRepo: UserRepositoryPort,
    private readonly passengerRepo: PassengerProfileRepositoryPort,
  ) {}

  async execute(
    command: RegisterPassengerCommand,
  ): Promise<AuthenticatedSessionView> {
    Password.validate(command.password);
    const normalizedPhone = PhoneNumber.parse(
      command.phone,
      command.phoneCountryCode,
    ).e164;
    const normalizedEmail = Email.createOptional(command.email)?.value ?? null;

    const existingByPhone = await this.userRepo.findByPhone(normalizedPhone);
    if (existingByPhone) {
      throw new ConflictDomainException(
        'Ya existe una cuenta registrada con ese número de celular.',
      );
    }

    if (normalizedEmail) {
      const existingByEmail = await this.userRepo.findByEmail(normalizedEmail);
      if (existingByEmail) {
        throw new ConflictDomainException(
          'Ya existe una cuenta registrada con ese correo electrónico.',
        );
      }
    }

    const { userId } = await this.authGateway.createAuthUser({
      email: normalizedEmail,
      phone: normalizedPhone,
      password: command.password,
      role: UserRole.PASSENGER,
      branchId: null,
    });

    try {
      const user = await this.userRepo.create({
        id: userId,
        role: UserRole.PASSENGER,
        branchId: null,
        firstName: command.firstName.trim(),
        lastName: command.lastName.trim(),
        email: normalizedEmail,
        phone: normalizedPhone,
        status: UserStatus.ACTIVE,
        mustChangePassword: false,
      });

      const passengerProfile = await this.passengerRepo.create({
        userId,
        defaultPaymentMethod:
          command.defaultPaymentMethod ?? PaymentMethod.CASH,
        emergencyContactName: command.emergencyContactName?.trim() || null,
        emergencyContactPhone: command.emergencyContactPhone
          ? PhoneNumber.parse(
              command.emergencyContactPhone,
              command.emergencyContactPhoneCountryCode,
            ).e164
          : null,
        isPhoneVerified: false,
      });

      let tokens;
      try {
        ({ tokens } = await this.authGateway.signInWithPhone(
          normalizedPhone,
          command.password,
        ));
      } catch (signInError) {
        if (
          signInError instanceof UnauthorizedDomainException &&
          signInError.message.startsWith('PHONE_PROVIDER_DISABLED')
        ) {
          if (normalizedEmail) {
            ({ tokens } = await this.authGateway.signInWithEmail(
              normalizedEmail,
              command.password,
            ));
          } else {
            throw new UnauthorizedDomainException(
              'Cuenta creada, pero el login solo con celular requiere habilitar Authentication -> Providers -> Phone en tu dashboard de Supabase.',
            );
          }
        } else {
          throw signInError;
        }
      }

      return {
        tokens,
        user: toUserSummaryView(user),
        branch: null,
        driverProfile: null,
        passengerProfile: toPassengerProfileView(passengerProfile),
      };
    } catch (error) {
      await this.userRepo.deleteById(userId).catch(() => undefined);
      await this.authGateway.deleteAuthUser(userId).catch(() => undefined);
      throw error;
    }
  }
}
