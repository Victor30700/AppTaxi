import { ValidationDomainException } from '../exceptions/domain.exception';

/**
 * Value Object para validar y normalizar correos electrónicos en el dominio.
 */
export class Email {
  private static readonly EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static create(rawEmail: string): Email {
    const normalized = rawEmail.trim().toLowerCase();
    if (
      normalized.length === 0 ||
      normalized.length > 254 ||
      !Email.EMAIL_REGEX.test(normalized)
    ) {
      throw new ValidationDomainException(
        `Correo electrónico inválido: "${rawEmail}".`,
      );
    }
    return new Email(normalized);
  }

  static createOptional(rawEmail?: string | null): Email | null {
    if (rawEmail === undefined || rawEmail === null || rawEmail.trim() === '') {
      return null;
    }
    return Email.create(rawEmail);
  }
}
