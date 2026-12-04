import { ValidationDomainException } from '../../../domain/exceptions/domain.exception';
import { AuthGatewayPort } from '../../../domain/ports/auth-gateway.port';
import { PasswordResetRepositoryPort } from '../../../domain/ports/password-reset-repository.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { Email } from '../../../domain/value-objects/email.vo';
import { Password } from '../../../domain/value-objects/password.vo';
import { verifyOtpCodeHash } from './password.utils';

export interface ResetPasswordCommand {
  email: string;
  code: string;
  newPassword: string;
}

export interface ResetPasswordResult {
  message: string;
}

export class ResetPasswordUseCase {
  constructor(
    private readonly authGateway: AuthGatewayPort,
    private readonly userRepo: UserRepositoryPort,
    private readonly passwordResetRepo: PasswordResetRepositoryPort,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<ResetPasswordResult> {
    const normalizedEmail = Email.create(command.email).value;
    const trimmedCode = command.code.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      throw new ValidationDomainException(
        'El código de verificación debe tener exactamente 6 dígitos numéricos.',
      );
    }

    Password.validate(command.newPassword);

    const user = await this.userRepo.findByEmail(normalizedEmail);
    if (!user || !user.isActive()) {
      throw new ValidationDomainException(
        'El código de verificación es inválido o ha expirado.',
      );
    }

    const activeCode = await this.passwordResetRepo.findLatestActiveByUserId(
      user.id,
    );
    if (!activeCode) {
      throw new ValidationDomainException(
        'El código de verificación es inválido o ha expirado.',
      );
    }

    if (activeCode.expiresAt.getTime() < Date.now()) {
      await this.passwordResetRepo.markUsed(activeCode.id);
      throw new ValidationDomainException(
        'El código de verificación ha expirado. Solicita uno nuevo.',
      );
    }

    if (activeCode.attempts >= activeCode.maxAttempts) {
      await this.passwordResetRepo.markUsed(activeCode.id);
      throw new ValidationDomainException(
        'Se superó el máximo de intentos permitidos. Solicita un nuevo código.',
      );
    }

    const isMatch = verifyOtpCodeHash(user.id, trimmedCode, activeCode.codeHash);
    if (!isMatch) {
      const updatedAttempts = await this.passwordResetRepo.incrementAttempts(
        activeCode.id,
      );
      if (updatedAttempts >= activeCode.maxAttempts) {
        await this.passwordResetRepo.markUsed(activeCode.id);
        throw new ValidationDomainException(
          'Código incorrecto. Se superó el máximo de intentos permitidos, solicita uno nuevo.',
        );
      }
      throw new ValidationDomainException(
        'El código de verificación es incorrecto.',
      );
    }

    await this.authGateway.updateAuthUserPassword(
      user.id,
      command.newPassword,
    );
    await this.passwordResetRepo.markUsed(activeCode.id);
    await this.userRepo.setMustChangePassword(user.id, false);

    return {
      message:
        'Contraseña restablecida correctamente. Ya puedes iniciar sesión con tu nueva contraseña.',
    };
  }
}
