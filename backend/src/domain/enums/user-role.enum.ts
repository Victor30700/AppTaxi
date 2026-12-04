export enum UserRole {
  ADMIN = 'ADMIN',
  BRANCH_ADMIN = 'BRANCH_ADMIN',
  DRIVER = 'DRIVER',
  PASSENGER = 'PASSENGER',
}

export enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SUSPENDED = 'SUSPENDED',
  PENDING_VERIFICATION = 'PENDING_VERIFICATION',
}

export enum VerificationStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

export enum PaymentMethod {
  CASH = 'CASH',
  QR = 'QR',
}

export enum TariffStrategy {
  ZONE = 'ZONE',
  TAXIMETER = 'TAXIMETER',
}

export enum BoliviaDepartment {
  LP = 'LP',
  CB = 'CB',
  SC = 'SC',
  OR = 'OR',
  PT = 'PT',
  TJ = 'TJ',
  CH = 'CH',
  BE = 'BE',
  PD = 'PD',
}

export const BOLIVIA_DEPARTMENT_CODES = [
  BoliviaDepartment.LP,
  BoliviaDepartment.CB,
  BoliviaDepartment.SC,
  BoliviaDepartment.OR,
  BoliviaDepartment.PT,
  BoliviaDepartment.TJ,
  BoliviaDepartment.CH,
  BoliviaDepartment.BE,
  BoliviaDepartment.PD,
] as const;

export type ExpedidoCode = BoliviaDepartment | (typeof BOLIVIA_DEPARTMENT_CODES)[number];

export enum AffiliateType {
  SOCIO_TITULAR = 'SOCIO_TITULAR',
  INQUILINO = 'INQUILINO',
  ASALARIADO = 'ASALARIADO',
}
