import { z } from 'zod';
import {
  getPhoneCountryByDialCode,
  PhoneCountryCode,
} from './phone-countries';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BOLIVIA_PHONE_REGEX = /^(?:\+591)?[567]\d{7}$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{6,}$/;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Normaliza espacios/guiones de un número de teléfono para validarlo.
 */
export function normalizePhoneInput(value: string): string {
  return value.trim().replace(/[\s-]/g, '');
}

/**
 * Valida si un string corresponde a un celular boliviano (8 dígitos o +591XXXXXXXX).
 */
export function isValidBoliviaPhone(value: string): boolean {
  return BOLIVIA_PHONE_REGEX.test(normalizePhoneInput(value));
}

/**
 * Valida si el identificador de login es un correo válido o celular boliviano.
 */
export function isValidLoginIdentifier(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@')) {
    return EMAIL_REGEX.test(trimmed);
  }
  return isValidBoliviaPhone(trimmed);
}

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo electrónico o número de celular.')
    .refine(
      isValidLoginIdentifier,
      'Ingresa un correo válido o un celular boliviano (8 dígitos o +591...).',
    ),
  password: z
    .string()
    .min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const updateMeSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
  })
  .superRefine((data, ctx) => {
    const country = getPhoneCountryByDialCode(data.phoneCountryCode);
    if (data.phoneCountryCode === PhoneCountryCode.BO) {
      if (!/^[567]\d{7}$/.test(data.phone)) {
        ctx.addIssue({
          code: 'custom',
          path: ['phone'],
          message: 'Para Bolivia ingresa 8 dígitos iniciando en 5, 6 o 7.',
        });
      }
      return;
    }

    if (
      data.phone.length < country.minDigits ||
      data.phone.length > country.maxDigits
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message:
          country.minDigits === country.maxDigits
            ? `Para ${country.name} ingresa ${country.minDigits} dígitos.`
            : `Para ${country.name} ingresa entre ${country.minDigits} y ${country.maxDigits} dígitos.`,
      });
    }
  });

export type UpdateMeFormValues = z.infer<typeof updateMeSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Ingresa tu contraseña actual.'),
    newPassword: z
      .string()
      .min(6, 'Debe tener al menos 6 caracteres.')
      .regex(
        STRONG_PASSWORD_REGEX,
        'Debe incluir al menos una letra y un número.',
      ),
    confirmPassword: z
      .string()
      .min(1, 'Confirma tu nueva contraseña.'),
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'La nueva contraseña debe ser distinta a la actual.',
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Ingresa tu correo electrónico.')
    .regex(EMAIL_REGEX, 'Ingresa un correo electrónico válido.'),
});

export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    code: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Ingresa el código numérico de 6 dígitos.'),
    newPassword: z
      .string()
      .min(6, 'Debe tener al menos 6 caracteres.')
      .regex(
        STRONG_PASSWORD_REGEX,
        'Debe incluir al menos una letra y un número.',
      ),
    confirmPassword: z
      .string()
      .min(1, 'Confirma tu nueva contraseña.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Las contraseñas no coinciden.',
  });

export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const DEPARTMENT_CODES = [
  'LP',
  'CB',
  'SC',
  'OR',
  'PT',
  'TJ',
  'CH',
  'BE',
  'PD',
] as const;

export const createBranchSchema = z.object({
  departmentCode: z.enum(DEPARTMENT_CODES, {
    error: 'Selecciona un departamento de Bolivia.',
  }),
  name: z
    .string()
    .trim()
    .min(3, 'El nombre de la sucursal debe tener al menos 3 caracteres.')
    .max(100, 'El nombre es demasiado largo.'),
  tariffStrategy: z.enum(['TAXIMETER', 'ZONE'], {
    error: 'Selecciona una estrategia tarifaria.',
  }),
});

export type CreateBranchFormValues = z.infer<typeof createBranchSchema>;

export const createBranchAdminSchema = z
  .object({
    branchId: z.string().min(1, 'Selecciona una sucursal.'),
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    email: z
      .string()
      .trim()
      .min(1, 'El correo electrónico es obligatorio.')
      .refine(
        (val) => EMAIL_REGEX.test(val),
        'Ingresa un correo electrónico válido.',
      ),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
  })
  .superRefine((data, ctx) => {
    validatePhoneByCountry(data.phoneCountryCode, data.phone, ctx);
  });

export type CreateBranchAdminFormValues = z.infer<typeof createBranchAdminSchema>;

export const DRIVER_AFFILIATE_TYPES = [
  'SOCIO_TITULAR',
  'INQUILINO',
  'ASALARIADO',
] as const;

export const VERIFICATION_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
] as const;

/**
 * Calcula la edad en años cumplidos a partir de una fecha ISO YYYY-MM-DD.
 */
export function calculateAgeYears(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const birth = new Date(year, month - 1, day);
  if (
    Number.isNaN(birth.getTime()) ||
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day
  ) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const monthDiff = today.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

function isAtLeast18(isoDate: string): boolean {
  const age = calculateAgeYears(isoDate);
  return age !== null && age >= 18 && age <= 100;
}

function validatePhoneByCountry(
  phoneCountryCode: PhoneCountryCode,
  phone: string,
  ctx: z.RefinementCtx,
) {
  const country = getPhoneCountryByDialCode(phoneCountryCode);
  if (phoneCountryCode === PhoneCountryCode.BO) {
    if (!/^[567]\d{7}$/.test(phone)) {
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'Para Bolivia ingresa 8 dígitos iniciando en 5, 6 o 7.',
      });
    }
    return;
  }

  if (phone.length < country.minDigits || phone.length > country.maxDigits) {
    ctx.addIssue({
      code: 'custom',
      path: ['phone'],
      message:
        country.minDigits === country.maxDigits
          ? `Para ${country.name} ingresa ${country.minDigits} dígitos.`
          : `Para ${country.name} ingresa entre ${country.minDigits} y ${country.maxDigits} dígitos.`,
    });
  }
}

export const createDriverSchema = z
  .object({
    branchId: z.string().optional(),
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    email: z
      .string()
      .trim()
      .min(1, 'El correo electrónico es obligatorio.')
      .refine((val) => EMAIL_REGEX.test(val), 'Ingresa un correo electrónico válido.'),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
    birthDate: z
      .string()
      .trim()
      .min(1, 'La fecha de nacimiento es obligatoria.')
      .refine(
        isAtLeast18,
        'El conductor debe ser mayor de 18 años (fecha válida YYYY-MM-DD).',
      ),
    ciNumber: z
      .string()
      .trim()
      .min(4, 'Ingresa un número de CI válido.')
      .max(20, 'Número de CI demasiado largo.')
      .refine(
        (val) => /^[0-9A-Za-z-]+$/.test(val),
        'El número de CI solo puede contener dígitos o letras.',
      ),
    ciComplement: z
      .string()
      .trim()
      .max(10, 'El complemento es demasiado largo.')
      .optional(),
    ciIssuedDept: z.enum(DEPARTMENT_CODES, {
      error: 'Selecciona el departamento de expedición del CI.',
    }),
    address: z
      .string()
      .trim()
      .min(5, 'Ingresa una dirección válida (mínimo 5 caracteres).')
      .max(200, 'La dirección es demasiado larga.'),
    affiliateType: z.enum(DRIVER_AFFILIATE_TYPES, {
      error: 'Selecciona el tipo de afiliación.',
    }),
  })
  .superRefine((data, ctx) => {
    validatePhoneByCountry(data.phoneCountryCode, data.phone, ctx);
  });

export type CreateDriverFormValues = z.infer<typeof createDriverSchema>;

export const updateDriverSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    email: z
      .string()
      .trim()
      .min(1, 'El correo electrónico es obligatorio.')
      .refine((val) => EMAIL_REGEX.test(val), 'Ingresa un correo electrónico válido.'),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
    birthDate: z
      .string()
      .trim()
      .min(1, 'La fecha de nacimiento es obligatoria.')
      .refine(
        isAtLeast18,
        'El conductor debe ser mayor de 18 años (fecha válida YYYY-MM-DD).',
      ),
    ciNumber: z
      .string()
      .trim()
      .min(4, 'Ingresa un número de CI válido.')
      .max(20, 'Número de CI demasiado largo.')
      .refine(
        (val) => /^[0-9A-Za-z-]+$/.test(val),
        'El número de CI solo puede contener dígitos o letras.',
      ),
    ciComplement: z
      .string()
      .trim()
      .max(10, 'El complemento es demasiado largo.')
      .optional(),
    ciIssuedDept: z.enum(DEPARTMENT_CODES, {
      error: 'Selecciona el departamento de expedición del CI.',
    }),
    address: z
      .string()
      .trim()
      .min(5, 'Ingresa una dirección válida (mínimo 5 caracteres).')
      .max(200, 'La dirección es demasiado larga.'),
    affiliateType: z.enum(DRIVER_AFFILIATE_TYPES, {
      error: 'Selecciona el tipo de afiliación.',
    }),
    reason: z
      .string()
      .trim()
      .max(300, 'El motivo no puede superar 300 caracteres.')
      .optional(),
  })
  .superRefine((data, ctx) => {
    validatePhoneByCountry(data.phoneCountryCode, data.phone, ctx);
  });

export type UpdateDriverFormValues = z.infer<typeof updateDriverSchema>;

export const verifyDriverSchema = z.object({
  status: z.enum(VERIFICATION_STATUSES, {
    error: 'Selecciona un estado de verificación.',
  }),
  notes: z
    .string()
    .trim()
    .min(5, 'Ingresa una observación de revisión (mínimo 5 caracteres).')
    .max(500, 'Las observaciones no pueden superar 500 caracteres.'),
});

export type VerifyDriverFormValues = z.infer<typeof verifyDriverSchema>;

export const PARTNER_AFFILIATE_TYPES = ['SOCIO', 'INQUILINO'] as const;

export const VEHICLE_STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE'] as const;

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PLATE_REGEX = /^[A-Za-z0-9\s-]{4,15}$/;

export function getMaxVehicleYear(): number {
  return new Date().getFullYear() + 1;
}

export const createPartnerSchema = z
  .object({
    branchId: z.string().optional(),
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
    entryDate: z
      .string()
      .trim()
      .refine(
        (val) => ISO_DATE_REGEX.test(val),
        'Selecciona una fecha de ingreso válida.',
      ),
    affiliateType: z.enum(PARTNER_AFFILIATE_TYPES, {
      error: 'Selecciona el tipo de afiliado.',
    }),
  })
  .superRefine((data, ctx) => {
    validatePhoneByCountry(data.phoneCountryCode, data.phone, ctx);
  });

export type CreatePartnerFormValues = z.infer<typeof createPartnerSchema>;

export const updatePartnerSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres.')
      .max(80, 'El nombre es demasiado largo.'),
    lastName: z
      .string()
      .trim()
      .min(2, 'El apellido debe tener al menos 2 caracteres.')
      .max(80, 'El apellido es demasiado largo.'),
    phoneCountryCode: z.nativeEnum(PhoneCountryCode),
    phone: z
      .string()
      .trim()
      .min(1, 'El celular es obligatorio.')
      .regex(/^\d+$/, 'Ingresa solo dígitos numéricos.'),
    entryDate: z
      .string()
      .trim()
      .refine(
        (val) => ISO_DATE_REGEX.test(val),
        'Selecciona una fecha de ingreso válida.',
      ),
    affiliateType: z.enum(PARTNER_AFFILIATE_TYPES, {
      error: 'Selecciona el tipo de afiliado.',
    }),
    isActive: z.boolean(),
  })
  .superRefine((data, ctx) => {
    validatePhoneByCountry(data.phoneCountryCode, data.phone, ctx);
  });

export type UpdatePartnerFormValues = z.infer<typeof updatePartnerSchema>;

export const createVehicleBrandSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre de la marca debe tener al menos 2 caracteres.')
    .max(60, 'El nombre de la marca es demasiado largo.'),
});

export type CreateVehicleBrandFormValues = z.infer<
  typeof createVehicleBrandSchema
>;

export const createVehicleModelSchema = z.object({
  brandId: z.string().min(1, 'Selecciona una marca.'),
  name: z
    .string()
    .trim()
    .min(1, 'Ingresa el nombre del modelo.')
    .max(80, 'El nombre del modelo es demasiado largo.'),
});

export type CreateVehicleModelFormValues = z.infer<
  typeof createVehicleModelSchema
>;

const vehicleYearSchema = z
  .number({ error: 'Ingresa un año válido.' })
  .int('El año debe ser un número entero.')
  .min(1950, 'El año no puede ser anterior a 1950.')
  .refine(
    (val) => val <= getMaxVehicleYear(),
    `El año no puede superar ${getMaxVehicleYear()}.`,
  );

export const createVehicleSchema = z.object({
  branchId: z.string().optional(),
  brandId: z.string().min(1, 'Selecciona una marca.'),
  modelId: z.string().min(1, 'Selecciona un modelo.'),
  plate: z
    .string()
    .trim()
    .min(4, 'Ingresa una placa válida (mínimo 4 caracteres).')
    .max(15, 'La placa es demasiado larga.')
    .refine(
      (val) => PLATE_REGEX.test(val),
      'La placa solo puede contener letras, números y guiones.',
    ),
  year: vehicleYearSchema,
  color: z
    .string()
    .trim()
    .min(2, 'Ingresa el color del vehículo.')
    .max(50, 'El color es demasiado largo.'),
});

export type CreateVehicleFormValues = z.infer<typeof createVehicleSchema>;

export const updateVehicleSchema = z.object({
  brandId: z.string().min(1, 'Selecciona una marca.'),
  modelId: z.string().min(1, 'Selecciona un modelo.'),
  plate: z
    .string()
    .trim()
    .min(4, 'Ingresa una placa válida (mínimo 4 caracteres).')
    .max(15, 'La placa es demasiado larga.')
    .refine(
      (val) => PLATE_REGEX.test(val),
      'La placa solo puede contener letras, números y guiones.',
    ),
  year: vehicleYearSchema,
  color: z
    .string()
    .trim()
    .min(2, 'Ingresa el color del vehículo.')
    .max(50, 'El color es demasiado largo.'),
  status: z.enum(VEHICLE_STATUSES, {
    error: 'Selecciona un estado del vehículo.',
  }),
  reason: z
    .string()
    .trim()
    .max(300, 'El motivo no puede superar 300 caracteres.')
    .optional(),
});

export type UpdateVehicleFormValues = z.infer<typeof updateVehicleSchema>;

export const createMobileGroupSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Ingresa el código del grupo (ej. AA).')
    .max(20, 'El código no puede superar 20 caracteres.'),
  name: z
    .string()
    .trim()
    .max(60, 'El nombre no puede superar 60 caracteres.')
    .optional(),
});

export type CreateMobileGroupFormValues = z.infer<
  typeof createMobileGroupSchema
>;

export const createMobileTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(60, 'El nombre no puede superar 60 caracteres.'),
  description: z
    .string()
    .trim()
    .max(200, 'La descripción no puede superar 200 caracteres.')
    .optional(),
});

export type CreateMobileTypeFormValues = z.infer<typeof createMobileTypeSchema>;

const mobileUnitBaseFields = {
  mobileNumber: z
    .string()
    .trim()
    .min(1, 'Selecciona o ingresa un número de móvil.')
    .max(20, 'Número de móvil demasiado largo.'),
  driverId: z.string().min(1, 'Selecciona un conductor disponible.'),
  vehicleId: z.string().min(1, 'Selecciona un vehículo disponible.'),
  groupId: z.string().min(1, 'Selecciona un grupo.'),
  mobileTypeId: z.string().min(1, 'Selecciona un tipo de móvil.'),
  driverIsOwner: z.boolean(),
  ownerKind: z.enum(['PARTNER', 'DRIVER']).optional(),
  ownerPartnerId: z.string().nullable().optional(),
  ownerDriverId: z.string().nullable().optional(),
  entryDate: z
    .string()
    .trim()
    .refine(
      (val) => ISO_DATE_REGEX.test(val),
      'Selecciona una fecha de ingreso válida.',
    ),
  affiliateType: z.enum(PARTNER_AFFILIATE_TYPES, {
    error: 'Selecciona el tipo de afiliado.',
  }),
};

function validateMobileUnitOwner(
  data: {
    driverIsOwner: boolean;
    ownerKind?: 'PARTNER' | 'DRIVER';
    ownerPartnerId?: string | null;
    ownerDriverId?: string | null;
  },
  ctx: z.RefinementCtx,
) {
  if (data.driverIsOwner) return;
  const kind = data.ownerKind ?? (data.ownerDriverId ? 'DRIVER' : 'PARTNER');
  if (kind === 'DRIVER') {
    if (!data.ownerDriverId || !data.ownerDriverId.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['ownerDriverId'],
        message: 'Selecciona el conductor propietario registrado.',
      });
    }
  } else if (!data.ownerPartnerId || !data.ownerPartnerId.trim()) {
    ctx.addIssue({
      code: 'custom',
      path: ['ownerPartnerId'],
      message: 'Selecciona un socio propietario o cambia el modo de titularidad.',
    });
  }
}

export const createMobileUnitSchema = z
  .object({
    branchId: z.string().optional(),
    ...mobileUnitBaseFields,
  })
  .superRefine(validateMobileUnitOwner);

export type CreateMobileUnitFormValues = z.infer<typeof createMobileUnitSchema>;

export const updateMobileUnitSchema = z
  .object({
    ...mobileUnitBaseFields,
    isActive: z.boolean(),
    isTemporaryVehicleReplacement: z.boolean().optional(),
    reason: z
      .string()
      .trim()
      .max(300, 'El motivo no puede superar 300 caracteres.')
      .optional(),
  })
  .superRefine(validateMobileUnitOwner);

export type UpdateMobileUnitFormValues = z.infer<typeof updateMobileUnitSchema>;

/**
 * Valida tipo MIME y peso máximo (5 MB) de una imagen antes de subirla a Supabase Storage.
 */
export function validateImageFile(file: File): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
    )
  ) {
    return 'Formato no permitido. Usa una imagen JPEG, PNG o WEBP.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'La imagen supera el límite de 5 MB.';
  }
  return null;
}
