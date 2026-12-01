import { ValidationDomainException } from '../exceptions/domain.exception';

/**
 * Normaliza la placa de un vehículo en Bolivia:
 * mayúsculas, sin espacios y validando caracteres alfanuméricos/guion.
 */
export function normalizeVehiclePlate(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  const alphanumericOnly = cleaned.replace(/[^A-Z0-9]/g, '');

  if (alphanumericOnly.length < 4 || alphanumericOnly.length > 15) {
    throw new ValidationDomainException(
      'La placa debe contener entre 4 y 15 caracteres alfanuméricos.',
    );
  }

  if (!/^[A-Z0-9-]+$/.test(cleaned)) {
    throw new ValidationDomainException(
      'La placa solo puede contener letras, números y guiones.',
    );
  }

  return cleaned;
}

export function plateComparisonKey(plate: string): string {
  return plate.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
