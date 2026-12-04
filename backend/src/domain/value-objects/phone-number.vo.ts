import { ValidationDomainException } from '../exceptions/domain.exception';

export interface CountryPhoneRule {
  countryCode: string;
  countryName: string;
  nationalPattern: RegExp;
  errorMessage: string;
}

/**
 * Reglas de validación de teléfonos por código de país.
 * Extensible: para soportar validaciones estrictas de otros países en el futuro,
 * basta con registrar una nueva entrada en este mapa.
 */
export const COUNTRY_PHONE_RULES: Record<string, CountryPhoneRule> = {
  '+591': {
    countryCode: '+591',
    countryName: 'Bolivia',
    nationalPattern: /^[567][0-9]{7}$/,
    errorMessage:
      'El número celular de Bolivia (+591) debe tener exactamente 8 dígitos y comenzar con 5, 6 o 7 (ej. 72011223).',
  },
};

export const DEFAULT_PHONE_COUNTRY_CODE = '+591';

/**
 * Value Object para teléfonos normalizados a formato E.164 (+<código><número>),
 * validando por separado código de país y número nacional.
 */
export class PhoneNumber {
  readonly countryCode: string;
  readonly nationalNumber: string;
  readonly e164: string;

  private constructor(countryCode: string, nationalNumber: string) {
    this.countryCode = countryCode;
    this.nationalNumber = nationalNumber;
    this.e164 = `${countryCode}${nationalNumber}`;
  }

  static normalizeCountryCode(rawCountryCode: string): string {
    const cleaned = rawCountryCode.replace(/[\s\-()]/g, '').trim();
    const withPlus = cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
    if (!/^\+[1-9][0-9]{0,3}$/.test(withPlus)) {
      throw new ValidationDomainException(
        `Código de país inválido: "${rawCountryCode}". Usa formato internacional (ej. "+591").`,
      );
    }
    return withPlus;
  }

  static fromParts(rawCountryCode: string, rawNumber: string): PhoneNumber {
    const countryCode = PhoneNumber.normalizeCountryCode(rawCountryCode);
    let digits = rawNumber.replace(/[\s\-()]/g, '').trim();

    if (digits.startsWith(countryCode)) {
      digits = digits.slice(countryCode.length);
    } else if (digits.startsWith('+')) {
      throw new ValidationDomainException(
        `El número "${rawNumber}" no coincide con el código de país "${countryCode}".`,
      );
    }

    if (!/^[0-9]+$/.test(digits)) {
      throw new ValidationDomainException(
        `El número telefónico "${rawNumber}" solo puede contener dígitos.`,
      );
    }

    const rule = COUNTRY_PHONE_RULES[countryCode];
    if (rule) {
      if (!rule.nationalPattern.test(digits)) {
        throw new ValidationDomainException(rule.errorMessage);
      }
      return new PhoneNumber(countryCode, digits);
    }

    const combined = `${countryCode}${digits}`;
    if (!/^\+[1-9][0-9]{7,14}$/.test(combined)) {
      throw new ValidationDomainException(
        `Número telefónico inválido: "${combined}". Debe cumplir el formato internacional E.164.`,
      );
    }
    return new PhoneNumber(countryCode, digits);
  }

  /**
   * Parsea un teléfono ya sea con `countryCode` separado o como string E.164 / local boliviano.
   */
  static parse(rawPhone: string, rawCountryCode?: string | null): PhoneNumber {
    if (rawCountryCode && rawCountryCode.trim() !== '') {
      return PhoneNumber.fromParts(rawCountryCode, rawPhone);
    }

    const cleaned = rawPhone.replace(/[\s\-()]/g, '').trim();
    if (!cleaned) {
      throw new ValidationDomainException('El número de celular es obligatorio.');
    }

    if (cleaned.startsWith('+')) {
      const matchedRuleCode = Object.keys(COUNTRY_PHONE_RULES)
        .sort((a, b) => b.length - a.length)
        .find((code) => cleaned.startsWith(code));

      if (matchedRuleCode) {
        return PhoneNumber.fromParts(
          matchedRuleCode,
          cleaned.slice(matchedRuleCode.length),
        );
      }

      if (!/^\+[1-9][0-9]{7,14}$/.test(cleaned)) {
        throw new ValidationDomainException(
          `Número telefónico inválido: "${rawPhone}". Usa 8 dígitos de Bolivia (empezando con 5, 6 o 7) o formato E.164.`,
        );
      }

      const prefixMatch = /^(\+[1-9][0-9]{0,2})([0-9]+)$/.exec(cleaned);
      if (!prefixMatch) {
        throw new ValidationDomainException(
          `Número telefónico inválido: "${rawPhone}".`,
        );
      }
      return new PhoneNumber(prefixMatch[1], prefixMatch[2]);
    }

    return PhoneNumber.fromParts(DEFAULT_PHONE_COUNTRY_CODE, cleaned);
  }
}
