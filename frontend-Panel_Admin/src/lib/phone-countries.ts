/**
 * Enum de códigos de país soportados para números de celular.
 */
export enum PhoneCountryCode {
  BO = '+591',
  AR = '+54',
  BR = '+55',
  PE = '+51',
  CO = '+57',
}

export interface PhoneCountryOption {
  iso: keyof typeof PhoneCountryCode;
  name: string;
  dialCode: PhoneCountryCode;
  placeholder: string;
  minDigits: number;
  maxDigits: number;
}

export const DEFAULT_PHONE_COUNTRY = PhoneCountryCode.BO;

export const PHONE_COUNTRIES: readonly PhoneCountryOption[] = [
  {
    iso: 'BO',
    name: 'Bolivia',
    dialCode: PhoneCountryCode.BO,
    placeholder: '71234567',
    minDigits: 8,
    maxDigits: 8,
  },
  {
    iso: 'AR',
    name: 'Argentina',
    dialCode: PhoneCountryCode.AR,
    placeholder: '1123456789',
    minDigits: 10,
    maxDigits: 11,
  },
  {
    iso: 'BR',
    name: 'Brasil',
    dialCode: PhoneCountryCode.BR,
    placeholder: '11987654321',
    minDigits: 10,
    maxDigits: 11,
  },
  {
    iso: 'PE',
    name: 'Perú',
    dialCode: PhoneCountryCode.PE,
    placeholder: '912345678',
    minDigits: 9,
    maxDigits: 9,
  },
  {
    iso: 'CO',
    name: 'Colombia',
    dialCode: PhoneCountryCode.CO,
    placeholder: '3101234567',
    minDigits: 10,
    maxDigits: 10,
  },
] as const;

export function getPhoneCountryByDialCode(
  dialCode?: string | null,
): PhoneCountryOption {
  return (
    PHONE_COUNTRIES.find((c) => c.dialCode === dialCode) ?? PHONE_COUNTRIES[0]
  );
}

/**
 * Extrae el código de país y el número local desde un teléfono E.164 o campos separados.
 */
export function splitPhoneParts(
  phone?: string | null,
  phoneCountryCode?: string | null,
  phoneNumber?: string | null,
): { countryCode: PhoneCountryCode; localNumber: string } {
  if (phoneCountryCode && phoneNumber) {
    const matched = getPhoneCountryByDialCode(phoneCountryCode);
    return {
      countryCode: matched.dialCode,
      localNumber: phoneNumber.replace(/\D/g, ''),
    };
  }

  const raw = (phone ?? '').trim().replace(/[\s-]/g, '');
  if (raw.startsWith('+')) {
    const sorted = [...PHONE_COUNTRIES].sort(
      (a, b) => b.dialCode.length - a.dialCode.length,
    );
    for (const country of sorted) {
      if (raw.startsWith(country.dialCode)) {
        return {
          countryCode: country.dialCode,
          localNumber: raw.slice(country.dialCode.length).replace(/\D/g, ''),
        };
      }
    }
  }

  return {
    countryCode: DEFAULT_PHONE_COUNTRY,
    localNumber: raw.replace(/\D/g, ''),
  };
}
