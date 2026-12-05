import { EmailSenderPort } from '../../../domain/ports/email-sender.port';
import { PasswordResetRepositoryPort } from '../../../domain/ports/password-reset-repository.port';
import { UserRepositoryPort } from '../../../domain/ports/user-repository.port';
import { Email } from '../../../domain/value-objects/email.vo';
import {
  generateOtpCode,
  getPasswordResetOtpTtlSeconds,
  hashOtpCode,
} from './password.utils';

export interface ForgotPasswordCommand {
  email: string;
}

export interface ForgotPasswordResult {
  message: string;
  expiresInSeconds: number;
}

const GENERIC_SUCCESS_MESSAGE =
  'Si el correo electrónico está registrado, enviamos un código de verificación de 6 dígitos.';

export class ForgotPasswordUseCase {
  constructor(
    private readonly userRepo: UserRepositoryPort,
    private readonly passwordResetRepo: PasswordResetRepositoryPort,
    private readonly emailSender: EmailSenderPort,
  ) {}

  async execute(command: ForgotPasswordCommand): Promise<ForgotPasswordResult> {
    const normalizedEmail = Email.create(command.email).value;
    const expiresInSeconds = getPasswordResetOtpTtlSeconds();

    const user = await this.userRepo.findByEmail(normalizedEmail);
    if (!user || !user.isActive() || !user.email) {
      return {
        message: GENERIC_SUCCESS_MESSAGE,
        expiresInSeconds,
      };
    }

    await this.passwordResetRepo.invalidateActiveByUserId(user.id);

    const code = generateOtpCode();
    const codeHash = hashOtpCode(user.id, code);
    const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

    const createdRecord = await this.passwordResetRepo.create({
      userId: user.id,
      codeHash,
      expiresAt,
      maxAttempts: 5,
    });

    try {
      await this.emailSender.sendPasswordResetCodeEmail({
        toEmail: user.email,
        fullName: user.fullName,
        code,
        expiresInSeconds,
      });
    } catch (error) {
      await this.passwordResetRepo
        .markUsed(createdRecord.id)
        .catch(() => undefined);
      throw error;
    }

    return {
      message: GENERIC_SUCCESS_MESSAGE,
      expiresInSeconds,
    };
  }
}
