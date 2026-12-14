import type { TariffStrategy, UserRole, UserStatus } from '../types/auth.types';
import type {
  DriverAffiliateType,
  VerificationStatus,
} from '../types/driver.types';
import type { PartnerAffiliateType } from '../types/partner.types';
import type {
  PlateVerificationStatus,
  VehiclePhotoTag,
  VehicleStatus,
} from '../types/vehicle.types';

export function getInitials(fullName?: string | null): string {
  if (!fullName) return 'AD';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRoleLabel(role: UserRole): string {
  switch (role) {
    case 'ADMIN':
      return 'Administrador Global';
    case 'BRANCH_ADMIN':
      return 'Admin de Sucursal';
    case 'DRIVER':
      return 'Conductor';
    case 'PASSENGER':
      return 'Pasajero';
  }
}

export function formatStatusLabel(status: UserStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Activa';
    case 'INACTIVE':
      return 'Inactiva';
    case 'SUSPENDED':
      return 'Suspendida';
    case 'PENDING_VERIFICATION':
      return 'Pendiente de verificación';
  }
}

export function formatTariffStrategy(strategy: TariffStrategy): string {
  return strategy === 'ZONE' ? 'Tarifa por Zonas' : 'Taxímetro';
}

export function formatDateTimeBo(iso?: string | null): string {
  if (!iso) return 'Sin registro';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Sin registro';
  return new Intl.DateTimeFormat('es-BO', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatDateBo(isoDate?: string | null): string {
  if (!isoDate) return 'Sin registro';
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatShortDateBo(iso?: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

export function formatDriverCi(
  ciNumber: string,
  ciComplement?: string | null,
  ciIssuedDept?: string | null,
): string {
  const base = ciComplement ? `${ciNumber}-${ciComplement}` : ciNumber;
  return ciIssuedDept ? `${base} ${ciIssuedDept}` : base;
}

export function formatDriverAffiliateType(type: DriverAffiliateType): string {
  switch (type) {
    case 'SOCIO_TITULAR':
      return 'Socio titular';
    case 'INQUILINO':
      return 'Inquilino';
    case 'ASALARIADO':
      return 'Asalariado';
  }
}

export function formatVerificationStatus(status: VerificationStatus): string {
  switch (status) {
    case 'APPROVED':
      return 'Aprobado';
    case 'PENDING':
      return 'Pendiente';
    case 'REJECTED':
      return 'Rechazado';
  }
}

export function formatPartnerAffiliateType(type: PartnerAffiliateType): string {
  return type === 'SOCIO' ? 'Socio' : 'Inquilino';
}

export function formatVehicleStatus(status: VehicleStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Activo';
    case 'MAINTENANCE':
      return 'Mantenimiento';
    case 'INACTIVE':
      return 'Inactivo';
  }
}

export function formatPlateVerificationStatus(
  status?: PlateVerificationStatus | null,
): string {
  switch (status) {
    case 'APPROVED':
      return 'Aprobada';
    case 'REJECTED':
      return 'Rechazada';
    case 'PENDING':
    default:
      return 'Pendiente';
  }
}

export const VEHICLE_PHOTO_SLOTS: ReadonlyArray<{
  tag: VehiclePhotoTag;
  label: string;
  description: string;
  highlightBadge?: string;
}> = [
  {
    tag: 'FRONT',
    label: 'Foto frontal',
    description: 'Vista delantera completa del vehículo',
    highlightBadge: 'Portada principal',
  },
  {
    tag: 'PLATE',
    label: 'Foto de placa',
    description: 'Toma enfocada y legible de la placa',
  },
  {
    tag: 'BACK',
    label: 'Foto trasera',
    description: 'Vista posterior del vehículo',
  },
  {
    tag: 'SIDE_LEFT',
    label: 'Costado izquierdo',
    description: 'Lateral izquierdo completo',
  },
  {
    tag: 'SIDE_RIGHT',
    label: 'Costado derecho',
    description: 'Lateral derecho completo',
  },
  {
    tag: 'INTERIOR',
    label: 'Interior y asientos',
    description: 'Estado de cabina y tapizado',
  },
];
