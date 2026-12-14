import type { BadgeVariant } from '../../../ui';
import type { DriverKardexType, VehicleKardexType } from '../types/kardex.types';

export interface MovementTypeMeta {
  label: string;
  variant: BadgeVariant;
}

export const VEHICLE_KARDEX_TYPE_META: Record<
  VehicleKardexType,
  MovementTypeMeta
> = {
  ENTRY: { label: 'Entrada', variant: 'success' },
  EXIT: { label: 'Salida / Baja', variant: 'danger' },
  SWAP: { label: 'Cambio definitivo', variant: 'info' },
  TEMP_REPLACEMENT: { label: 'Reemplazo temporal', variant: 'warning' },
  RETURN_TO_PRIMARY: { label: 'Retorno a titular', variant: 'success' },
  MOBILE_NUMBER_CHANGE: { label: 'Cambio de móvil', variant: 'info' },
  VEHICLE_EDIT: { label: 'Edición de datos', variant: 'neutral' },
  PHOTO_UPDATE: { label: 'Foto actualizada', variant: 'info' },
  PLATE_VERIFICATION_CHANGE: { label: 'Verificación placa', variant: 'warning' },
};

export const DRIVER_KARDEX_TYPE_META: Record<
  DriverKardexType,
  MovementTypeMeta
> = {
  ENTRY: { label: 'Entrada', variant: 'success' },
  EXIT: { label: 'Salida', variant: 'danger' },
  SWAP: { label: 'Intercambio', variant: 'info' },
  MOBILE_NUMBER_CHANGE: { label: 'Cambio de móvil', variant: 'info' },
  DRIVER_EDIT: { label: 'Edición de datos', variant: 'neutral' },
  DOCUMENT_UPDATE: { label: 'Foto de CI', variant: 'info' },
  VERIFICATION_CHANGE: { label: 'Verificación CI', variant: 'warning' },
};

export const VEHICLE_KARDEX_TYPE_OPTIONS: Array<{
  value: string;
  label: string;
}> = [
  { value: '', label: 'Todos los movimientos' },
  ...(Object.keys(VEHICLE_KARDEX_TYPE_META) as VehicleKardexType[]).map(
    (key) => ({
      value: key,
      label: VEHICLE_KARDEX_TYPE_META[key].label,
    }),
  ),
];

export const DRIVER_KARDEX_TYPE_OPTIONS: Array<{
  value: string;
  label: string;
}> = [
  { value: '', label: 'Todos los movimientos' },
  ...(Object.keys(DRIVER_KARDEX_TYPE_META) as DriverKardexType[]).map((key) => ({
    value: key,
    label: DRIVER_KARDEX_TYPE_META[key].label,
  })),
];

const CHANGED_FIELD_LABELS: Record<string, string> = {
  brand: 'Marca',
  model: 'Modelo',
  plate: 'Placa',
  year: 'Año',
  color: 'Color',
  status: 'Estado',
  plate_verification_status: 'Verificación de placa',
  phone: 'Celular',
  email: 'Correo',
  birth_date: 'Fecha de nacimiento',
  address: 'Dirección',
  affiliate_type: 'Tipo de afiliado',
  ci_number: 'Número de CI',
  ci_complement: 'Complemento CI',
  ci_issued_dept: 'Expedido CI',
  verification_status: 'Verificación de CI',
};

export function formatChangedFieldLabel(field: string | null): string | null {
  if (!field) return null;
  return CHANGED_FIELD_LABELS[field.toLowerCase()] ?? field;
}

export function formatPhotoTagLabel(tag?: string | null): string {
  switch (tag?.toUpperCase()) {
    case 'PLATE':
      return 'Foto de placa';
    case 'FRONT':
      return 'Foto frontal';
    case 'BACK':
      return 'Foto trasera';
    case 'SIDE_LEFT':
      return 'Costado izquierdo';
    case 'SIDE_RIGHT':
      return 'Costado derecho';
    case 'INTERIOR':
      return 'Interior';
    default:
      return 'Fotografía del vehículo';
  }
}

export function formatDocumentTypeLabel(docType?: string | null): string {
  switch (docType?.toUpperCase()) {
    case 'CI_FRONT':
      return 'Carnet de identidad — Anverso';
    case 'CI_BACK':
      return 'Carnet de identidad — Reverso';
    default:
      return 'Documento de identidad';
  }
}
