export interface KardexPdfFilterTag {
  label: string;
  value: string;
}

export interface VehicleKardexPdfHeader {
  plate: string;
  brandModel: string;
  year: number;
  color: string;
  statusLabel: string;
  plateVerificationLabel: string;
  isAssigned: boolean;
  currentMobileNumber: string | null;
  currentDriverName: string | null;
}

export interface VehicleKardexPdfRow {
  eventDateOnly: string;
  eventTimeOnly: string;
  movementTypeCode: string;
  movementTypeLabel: string;
  mobileLabel: string;
  primaryPlate: string;
  primaryBrandModel: string;
  incomingPlate: string | null;
  incomingBrandModel: string | null;
  outgoingPlate: string | null;
  outgoingBrandModel: string | null;
  detailTitle: string | null;
  detailBody: string | null;
  reason: string;
  recordedBy: string;
}

export interface VehicleKardexPdfPayload {
  companyName: string;
  logoDataUrl?: string | null;
  branchLabel: string;
  generatedBy: string;
  generatedAtFormatted: string;
  mode: 'GLOBAL' | 'VEHICLE';
  appliedFilters: KardexPdfFilterTag[];
  vehicleHeader?: VehicleKardexPdfHeader;
  rows: VehicleKardexPdfRow[];
}

export interface DriverKardexPdfHeader {
  fullName: string;
  ciFormatted: string;
  phone: string;
  email: string;
  birthDate: string;
  address: string;
  affiliateTypeLabel: string;
  verificationStatusLabel: string;
  statusLabel: string;
  currentMobileNumber: string | null;
  currentVehicleLabel: string | null;
}

export interface DriverKardexPdfRow {
  eventDateOnly: string;
  eventTimeOnly: string;
  movementTypeCode: string;
  movementTypeLabel: string;
  mobileLabel: string;
  incomingName: string | null;
  incomingCi: string | null;
  outgoingName: string | null;
  outgoingCi: string | null;
  detailTitle: string | null;
  detailBody: string | null;
  reason: string;
  recordedBy: string;
}

export interface DriverKardexPdfPayload {
  companyName: string;
  logoDataUrl?: string | null;
  branchLabel: string;
  generatedBy: string;
  generatedAtFormatted: string;
  mode: 'GLOBAL' | 'DRIVER';
  appliedFilters: KardexPdfFilterTag[];
  driverHeader?: DriverKardexPdfHeader;
  rows: DriverKardexPdfRow[];
}

export abstract class KardexPdfGeneratorPort {
  abstract generateVehicleKardexPdf(
    payload: VehicleKardexPdfPayload,
  ): Promise<Buffer>;

  abstract generateDriverKardexPdf(
    payload: DriverKardexPdfPayload,
  ): Promise<Buffer>;
}
