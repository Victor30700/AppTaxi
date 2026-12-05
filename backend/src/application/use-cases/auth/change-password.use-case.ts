import { User } from '../../../domain/entities/user.entity';
import {
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import {
  AuthGatewayPort,
  AuthTokens,
} from '../../../domain/ports/auth-gateway.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { Password } from '../../../domain/value-objects/password.vo';

export interface ChangePasswordCommand {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResult {
  message: string;
  tokens: AuthTokens;
}

export class ChangePasswordUseCase {
  constructor(
    private readonly authGateway: AuthGatewayPort,
    private readonly userRepo: UserRepositoryPort,
  ) {}

  private async authenticateForUser(
    user: User,
    password: string,
  ): Promise<AuthTokens> {
    if (user.email) {
      const { tokens } = await this.authGateway.signInWithEmail(
        user.email,
        password,
      );
      return tokens;
    }

    try {
      const { tokens } = await this.authGateway.signInWithPhone(
        user.phone,
        password,
      );
      return tokens;
    } catch (error) {
      if (
        error instanceof UnauthorizedDomainException &&
        error.message.startsWith('PHONE_PROVIDER_DISABLED')
      ) {
        throw new UnauthorizedDomainException(
          'El inicio de sesión por celular está deshabilitado en Supabase Auth y esta cuenta no tiene correo registrado.',
        );
      }
      throw error;
    }
  }

  async execute(
    actor: User,
    command: ChangePasswordCommand,
  ): Promise<ChangePasswordResult> {
    if (!command.currentPassword || typeof command.currentPassword !== 'string') {
      throw new ValidationDomainException('Debes enviar tu contraseña actual.');
    }

    Password.validate(command.newPassword);

    if (command.currentPassword === command.newPassword) {
      throw new ValidationDomainException(
        'La nueva contraseña debe ser diferente a la contraseña actual.',
      );
    }

    try {
      await this.authenticateForUser(actor, command.currentPassword);
    } catch (error) {
      if (
        error instanceof UnauthorizedDomainException &&
        !error.message.includes('Supabase Auth')
      ) {
        throw new UnauthorizedDomainException(
          'La contraseña actual es incorrecta.',
        );
      }
      throw error;
    }

    await this.authGateway.updateAuthUserPassword(
      actor.id,
      command.newPassword,
    );
    await this.userRepo.setMustChangePassword(actor.id, false);

    const tokens = await this.authenticateForUser(actor, command.newPassword);

    return {
      message: 'Contraseña actualizada correctamente.',
      tokens,
    };
  }
}
