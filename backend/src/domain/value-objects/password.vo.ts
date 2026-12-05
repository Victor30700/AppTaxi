import { ValidationDomainException } from '../exceptions/domain.exception';

const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

export class Password {
  readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static validate(raw: string): Password {
    if (typeof raw !== 'string' || raw.length < MIN_PASSWORD_LENGTH) {
      throw new ValidationDomainException(
        `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
      );
    }

    if (raw.length > MAX_PASSWORD_LENGTH) {
      throw new ValidationDomainException(
        `La contraseña no puede superar los ${MAX_PASSWORD_LENGTH} caracteres.`,
      );
    }

    const hasLetter = /[A-Za-z]/.test(raw);
    const hasDigit = /\d/.test(raw);
    if (!hasLetter || !hasDigit) {
      throw new ValidationDomainException(
        'La contraseña debe contener al menos una letra y un número.',
      );
    }

    return new Password(raw);
  }
}
