import { User } from '../../../domain/entities/user.entity';
import {
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import {
  DriverKardexPdfPayload,
  DriverKardexPdfRow,
  KardexPdfFilterTag,
  KardexPdfGeneratorPort,
  VehicleKardexPdfPayload,
  VehicleKardexPdfRow,
} from '../../../domain/ports/kardex-pdf-generator.port';
import {
  DriverKardexRecord,
  KardexRepositoryPort,
  VehicleKardexRecord,
} from '../../../domain/ports/kardex-repository.port';
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { SystemSettingsRepositoryPort } from '../../../domain/ports/system-settings-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import { plateComparisonKey } from '../../../domain/value-objects/vehicle-plate.vo';

const DEFAULT_MAX_ROWS = 5000;
const DEFAULT_MAX_RANGE_DAYS = 93;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 86_400_000;
const BOLIVIA_TIMEZONE = 'America/La_Paz';

export interface KardexPdfExportResult {
  buffer: Buffer;
  filename: string;
  rowCount: number;
}

function getMaxRows(): number {
  const parsed = Number(process.env.KARDEX_PDF_MAX_ROWS);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : DEFAULT_MAX_ROWS;
}

function getMaxRangeDays(): number {
  const parsed = Number(process.env.KARDEX_PDF_MAX_RANGE_DAYS);
  return Number.isInteger(parsed) && parsed >= 1
    ? parsed
    : DEFAULT_MAX_RANGE_DAYS;
}

function getCompanyNameFallback(): string {
  return process.env.COMPANY_NAME?.trim() || 'AppTaxi';
}

async function resolvePdfBranding(
  settingsRepo: SystemSettingsRepositoryPort,
  storage: MediaStoragePort,
): Promise<{ companyName: string; logoDataUrl: string | null }> {
  try {
    const settings = await settingsRepo.getSettings();
    const companyName = settings.appName?.trim() || getCompanyNameFallback();
    let logoDataUrl: string | null = null;
    if (settings.logoStoragePath) {
      const logoBuffer = await storage.downloadSystemLogo(
        settings.logoStoragePath,
      );
      if (logoBuffer && logoBuffer.byteLength > 0) {
        logoDataUrl = `data:image/png;base64,${logoBuffer.toString('base64')}`;
      }
    }
    return { companyName, logoDataUrl };
  } catch {
    return { companyName: getCompanyNameFallback(), logoDataUrl: null };
  }
}

function parseDateBound(
  raw: string | undefined,
  bound: 'from' | 'to',
): Date | undefined {
  if (!raw?.trim()) {
    return undefined;
  }
  const trimmed = raw.trim();
  const normalized = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}T${bound === 'from' ? '00:00:00.000Z' : '23:59:59.999Z'}`
    : trimmed;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationDomainException(
      bound === 'from'
        ? 'La fecha inicial (fromDate) no tiene un formato válido.'
        : 'La fecha final (toDate) no tiene un formato válido.',
    );
  }
  return parsed;
}

function resolveGlobalDateRange(
  rawFrom: string | undefined,
  rawTo: string | undefined,
  maxRangeDays: number,
): { fromDate: Date; toDate: Date; defaulted: boolean } {
  let fromDate = parseDateBound(rawFrom, 'from');
  let toDate = parseDateBound(rawTo, 'to');
  let defaulted = false;

  if (!fromDate && !toDate) {
    toDate = new Date();
    fromDate = new Date(toDate.getTime() - maxRangeDays * MS_PER_DAY);
    defaulted = true;
  } else if (fromDate && !toDate) {
    toDate = new Date(fromDate.getTime() + maxRangeDays * MS_PER_DAY);
  } else if (!fromDate && toDate) {
    fromDate = new Date(toDate.getTime() - maxRangeDays * MS_PER_DAY);
  }

  if (fromDate! > toDate!) {
    throw new ValidationDomainException(
      'La fecha inicial (fromDate) no puede ser mayor a la fecha final (toDate).',
    );
  }

  const maxAllowedMs = (maxRangeDays + 1) * MS_PER_DAY;
  if (toDate!.getTime() - fromDate!.getTime() > maxAllowedMs) {
    throw new ValidationDomainException(
      `El rango de fechas para el reporte global no puede superar los ${maxRangeDays} días (aprox. 3 meses). Por favor reduzca el rango o filtre por una entidad específica.`,
    );
  }

  return { fromDate: fromDate!, toDate: toDate!, defaulted };
}

function formatBoliviaParts(date: Date): { dateOnly: string; timeOnly: string } {
  const parts = new Intl.DateTimeFormat('es-BO', {
    timeZone: BOLIVIA_TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';
  return {
    dateOnly: `${get('day')}/${get('month')}/${get('year')}`,
    timeOnly: `${get('hour')}:${get('minute')}`,
  };
}

function formatBoliviaDateTime(date: Date): string {
  const { dateOnly, timeOnly } = formatBoliviaParts(date);
  return `${dateOnly} ${timeOnly}`;
}

function formatDateYmdBolivia(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BOLIVIA_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? '00';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function sanitizeFilenameSegment(value: string): string {
  return value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '')
    .slice(0, 32);
}

const VALUE_LABELS_ES: Record<string, string> = {
  ACTIVE: 'Activo',
  INACTIVE: 'Inactivo',
  MAINTENANCE: 'Mantenimiento',
  SUSPENDED: 'Suspendido',
  BANNED: 'Bloqueado',
  PENDING: 'Pendiente',
  APPROVED: 'Aprobado',
  REJECTED: 'Rechazado',
  OWNER: 'Propietario',
  TENANT: 'Inquilino',
  DRIVER: 'Chofer',
  RENTER: 'Alquilador',
  PARTNER: 'Socio',
};

function translateEnumValue(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  const upper = value.trim().toUpperCase();
  return VALUE_LABELS_ES[upper] ?? value;
}

const VEHICLE_MOVEMENT_LABELS: Record<VehicleKardexType, string> = {
  [VehicleKardexType.ENTRY]: 'Entrada',
  [VehicleKardexType.EXIT]: 'Salida',
  [VehicleKardexType.SWAP]: 'Cambio definitivo',
  [VehicleKardexType.TEMP_REPLACEMENT]: 'Reemplazo temporal',
  [VehicleKardexType.RETURN_TO_PRIMARY]: 'Retorno principal',
  [VehicleKardexType.MOBILE_NUMBER_CHANGE]: 'Cambio Nro. Móvil',
  [VehicleKardexType.VEHICLE_EDIT]: 'Edición de datos',
  [VehicleKardexType.PHOTO_UPDATE]: 'Actualización foto',
  [VehicleKardexType.PLATE_VERIFICATION_CHANGE]: 'Verificación placa',
};

const DRIVER_MOVEMENT_LABELS: Record<DriverKardexType, string> = {
  [DriverKardexType.ENTRY]: 'Entrada',
  [DriverKardexType.EXIT]: 'Salida',
  [DriverKardexType.SWAP]: 'Intercambio',
  [DriverKardexType.MOBILE_NUMBER_CHANGE]: 'Cambio Nro. Móvil',
  [DriverKardexType.DRIVER_EDIT]: 'Edición de datos',
  [DriverKardexType.DOCUMENT_UPDATE]: 'Actualización CI',
  [DriverKardexType.VERIFICATION_CHANGE]: 'Verificación CI',
};

const VEHICLE_FIELD_LABELS: Record<string, string> = {
  brand: 'Marca',
  model: 'Modelo',
  plate: 'Placa',
  year: 'Año',
  color: 'Color',
  status: 'Estado operativo',
  plate_photo: 'Foto de placa',
  front_photo: 'Foto frontal',
  plate_verification_status: 'Verificación de placa',
};

const DRIVER_FIELD_LABELS: Record<string, string> = {
  first_name: 'Nombres',
  last_name: 'Apellidos',
  phone: 'Teléfono',
  email: 'Correo electrónico',
  birth_date: 'Fecha de nacimiento',
  address: 'Dirección',
  affiliate_type: 'Tipo de afiliado',
  ci_number: 'Número de CI',
  ci_complement: 'Complemento CI',
  ci_issued_dept: 'Expedido CI',
  ci_front_photo: 'Foto CI anverso',
  ci_back_photo: 'Foto CI reverso',
  ci_back_archived: 'Foto CI reverso',
  verification_status: 'Verificación CI',
};

function mapVehicleRowToPdf(record: VehicleKardexRecord): VehicleKardexPdfRow {
  const { dateOnly, timeOnly } = formatBoliviaParts(record.eventDate);
  const mobileLabel = record.previousMobileNumber
    ? `#${record.previousMobileNumber} -> #${record.mobileNumber ?? '-'}`
    : record.mobileNumber
      ? `#${record.mobileNumber}`
      : 'Sin asignar';

  let detailTitle: string | null = null;
  let detailBody: string | null = null;

  if (record.changedField) {
    detailTitle =
      VEHICLE_FIELD_LABELS[record.changedField] ?? record.changedField;
    if (record.previousPhoto || record.newPhoto) {
      const parts: string[] = [];
      if (record.previousPhoto) {
        parts.push('Foto anterior archivada');
      }
      if (record.newPhoto) {
        parts.push('Nueva foto cargada');
      }
      detailBody = parts.join(' / ');
    } else if (record.previousValue !== null || record.newValue !== null) {
      detailBody = `${translateEnumValue(record.previousValue)} -> ${translateEnumValue(record.newValue)}`;
    }
  }

  return {
    eventDateOnly: dateOnly,
    eventTimeOnly: timeOnly,
    movementTypeCode: record.movementType,
    movementTypeLabel:
      VEHICLE_MOVEMENT_LABELS[record.movementType] ?? record.movementType,
    mobileLabel,
    primaryPlate: record.primaryVehicle.plate,
    primaryBrandModel:
      `${record.primaryVehicle.brandName} ${record.primaryVehicle.modelName}`.trim(),
    incomingPlate: record.incomingVehicle?.plate ?? null,
    incomingBrandModel: record.incomingVehicle
      ? `${record.incomingVehicle.brandName} ${record.incomingVehicle.modelName}`.trim()
      : null,
    outgoingPlate: record.outgoingVehicle?.plate ?? null,
    outgoingBrandModel: record.outgoingVehicle
      ? `${record.outgoingVehicle.brandName} ${record.outgoingVehicle.modelName}`.trim()
      : null,
    detailTitle,
    detailBody,
    reason: record.reason,
    recordedBy:
      `${record.recordedByFirstName} ${record.recordedByLastName}`.trim(),
  };
}

function mapDriverRowToPdf(record: DriverKardexRecord): DriverKardexPdfRow {
  const { dateOnly, timeOnly } = formatBoliviaParts(record.eventDate);
  const mobileLabel = record.previousMobileNumber
    ? `#${record.previousMobileNumber} -> #${record.mobileNumber ?? '-'}`
    : record.mobileNumber
      ? `#${record.mobileNumber}`
      : 'Sin asignar';

  let detailTitle: string | null = null;
  let detailBody: string | null = null;

  if (record.changedField) {
    detailTitle =
      DRIVER_FIELD_LABELS[record.changedField] ?? record.changedField;
    if (record.previousDocument || record.newDocument) {
      const parts: string[] = [];
      if (record.previousDocument) {
        parts.push('Documento anterior archivado');
      }
      if (record.newDocument) {
        parts.push('Nuevo documento cargado');
      }
      detailBody = parts.join(' / ');
    } else if (record.previousValue !== null || record.newValue !== null) {
      detailBody = `${translateEnumValue(record.previousValue)} -> ${translateEnumValue(record.newValue)}`;
    }
  }

  return {
    eventDateOnly: dateOnly,
    eventTimeOnly: timeOnly,
    movementTypeCode: record.movementType,
    movementTypeLabel:
      DRIVER_MOVEMENT_LABELS[record.movementType] ?? record.movementType,
    mobileLabel,
    incomingName: record.incomingDriver
      ? `${record.incomingDriver.firstName} ${record.incomingDriver.lastName}`.trim()
      : null,
    incomingCi: record.incomingDriver?.ciNumber ?? null,
    outgoingName: record.outgoingDriver
      ? `${record.outgoingDriver.firstName} ${record.outgoingDriver.lastName}`.trim()
      : null,
    outgoingCi: record.outgoingDriver?.ciNumber ?? null,
    detailTitle,
    detailBody,
    reason: record.reason,
    recordedBy:
      `${record.recordedByFirstName} ${record.recordedByLastName}`.trim(),
  };
}

export interface ExportVehicleKardexPdfQuery {
  branchId?: string;
  plate?: string;
  brandModel?: string;
  reason?: string;
  movementType?: VehicleKardexType;
  fromDate?: string;
  toDate?: string;
}

export class ExportVehicleKardexPdfUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly kardexRepo: KardexRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly pdfGenerator: KardexPdfGeneratorPort,
    private readonly systemSettingsRepo: SystemSettingsRepositoryPort,
    private readonly storage: MediaStoragePort,
  ) {}

  async execute(
    actor: User,
    query: ExportVehicleKardexPdfQuery,
  ): Promise<KardexPdfExportResult> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const maxRows = getMaxRows();
    const maxRangeDays = getMaxRangeDays();
    const now = new Date();
    const todayStr = formatDateYmdBolivia(now);
    const trimmedPlate = query.plate?.trim();
    const appliedFilters: KardexPdfFilterTag[] = [];

    if (trimmedPlate) {
      const plateKey = plateComparisonKey(trimmedPlate);
      if (!plateKey) {
        throw new ValidationDomainException(
          'La placa proporcionada no es válida.',
        );
      }

      const fromDate = parseDateBound(query.fromDate, 'from');
      const toDate = parseDateBound(query.toDate, 'to');
      if (fromDate && toDate && fromDate > toDate) {
        throw new ValidationDomainException(
          'La fecha inicial (fromDate) no puede ser mayor a la fecha final (toDate).',
        );
      }

      const vehicle = await this.vehicleRepo.findByNormalizedPlate(plateKey);
      if (!vehicle) {
        throw new EntityNotFoundException('Vehículo', trimmedPlate);
      }

      if (
        actor.role === UserRole.BRANCH_ADMIN &&
        vehicle.branchId !== actor.branchId
      ) {
        throw new ForbiddenBranchScopeException(
          'No tienes permisos para exportar el kardex de vehículos de otra sucursal.',
        );
      }

      const [activeUnit, branch, rows] = await Promise.all([
        this.mobileUnitRepo.findActiveByVehicleId(vehicle.id),
        this.branchRepo.findById(vehicle.branchId),
        this.kardexRepo.findVehicleKardex({
          vehicleId: vehicle.id,
          movementType: query.movementType,
          reason: query.reason?.trim() || undefined,
          fromDate,
          toDate,
          limit: maxRows + 1,
        }),
      ]);

      if (rows.length > maxRows) {
        throw new ValidationDomainException(
          `La consulta supera el máximo de ${maxRows} registros permitidos para exportar a PDF. Por favor aplique o reduzca el rango de fechas.`,
        );
      }

      appliedFilters.push({ label: 'Placa', value: vehicle.plate });
      if (fromDate || toDate) {
        appliedFilters.push({
          label: 'Periodo',
          value: `${fromDate ? formatDateYmdBolivia(fromDate) : 'Inicio'} al ${toDate ? formatDateYmdBolivia(toDate) : 'Hoy'}`,
        });
      } else {
        appliedFilters.push({ label: 'Periodo', value: 'Historial completo' });
      }
      if (query.movementType) {
        appliedFilters.push({
          label: 'Tipo',
          value:
            VEHICLE_MOVEMENT_LABELS[query.movementType] ?? query.movementType,
        });
      }
      if (query.reason?.trim()) {
        appliedFilters.push({ label: 'Motivo', value: query.reason.trim() });
      }

      const branding = await resolvePdfBranding(
        this.systemSettingsRepo,
        this.storage,
      );

      const payload: VehicleKardexPdfPayload = {
        companyName: branding.companyName,
        logoDataUrl: branding.logoDataUrl,
        branchLabel: branch
          ? `${branch.name} (${branch.departmentCode})`
          : 'Sucursal',
        generatedBy: `${actor.firstName} ${actor.lastName}`.trim(),
        generatedAtFormatted: formatBoliviaDateTime(now),
        mode: 'VEHICLE',
        appliedFilters,
        vehicleHeader: {
          plate: vehicle.plate,
          brandModel: `${vehicle.brandName} ${vehicle.modelName}`.trim(),
          year: vehicle.year,
          color: vehicle.color,
          statusLabel: translateEnumValue(vehicle.status),
          plateVerificationLabel: translateEnumValue(
            vehicle.plateVerificationStatus,
          ),
          isAssigned: vehicle.isAssigned,
          currentMobileNumber: activeUnit?.mobileNumber ?? null,
          currentDriverName: activeUnit
            ? `${activeUnit.driverFirstName} ${activeUnit.driverLastName}`.trim()
            : null,
        },
        rows: rows.map(mapVehicleRowToPdf),
      };

      const buffer = await this.pdfGenerator.generateVehicleKardexPdf(payload);
      const plateSlug = sanitizeFilenameSegment(vehicle.plate);
      return {
        buffer,
        filename: `kardex-vehiculo-${plateSlug || 'detalle'}-${todayStr}.pdf`,
        rowCount: rows.length,
      };
    }

    // Modo Global (siempre acotado a una sola sucursal)
    const scopedBranchId =
      actor.role === UserRole.ADMIN ? query.branchId?.trim() : actor.branchId!;
    if (!scopedBranchId) {
      throw new ValidationDomainException(
        'El parámetro branchId es obligatorio para exportar el kardex global de una sucursal.',
      );
    }

    const branch = await this.branchRepo.findById(scopedBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', scopedBranchId);
    }

    const { fromDate, toDate, defaulted } = resolveGlobalDateRange(
      query.fromDate,
      query.toDate,
      maxRangeDays,
    );

    const rows = await this.kardexRepo.findVehicleKardex({
      branchId: scopedBranchId,
      brandModel: query.brandModel?.trim() || undefined,
      reason: query.reason?.trim() || undefined,
      movementType: query.movementType,
      fromDate,
      toDate,
      limit: maxRows + 1,
    });

    if (rows.length > maxRows) {
      throw new ValidationDomainException(
        `La consulta supera el máximo de ${maxRows} registros permitidos para exportar a PDF. Reduzca el rango de fechas o agregue un filtro adicional.`,
      );
    }

    appliedFilters.push({
      label: 'Periodo',
      value: `${formatDateYmdBolivia(fromDate)} al ${formatDateYmdBolivia(toDate)}${defaulted ? ` (últimos ${maxRangeDays} días)` : ''}`,
    });
    if (query.brandModel?.trim()) {
      appliedFilters.push({
        label: 'Marca/Modelo',
        value: query.brandModel.trim(),
      });
    }
    if (query.movementType) {
      appliedFilters.push({
        label: 'Tipo',
        value:
          VEHICLE_MOVEMENT_LABELS[query.movementType] ?? query.movementType,
      });
    }
    if (query.reason?.trim()) {
      appliedFilters.push({ label: 'Motivo', value: query.reason.trim() });
    }

    const branding = await resolvePdfBranding(
      this.systemSettingsRepo,
      this.storage,
    );

    const payload: VehicleKardexPdfPayload = {
      companyName: branding.companyName,
      logoDataUrl: branding.logoDataUrl,
      branchLabel: `${branch.name} (${branch.departmentCode})`,
      generatedBy: `${actor.firstName} ${actor.lastName}`.trim(),
      generatedAtFormatted: formatBoliviaDateTime(now),
      mode: 'GLOBAL',
      appliedFilters,
      rows: rows.map(mapVehicleRowToPdf),
    };

    const buffer = await this.pdfGenerator.generateVehicleKardexPdf(payload);
    return {
      buffer,
      filename: `kardex-vehiculos-${todayStr}.pdf`,
      rowCount: rows.length,
    };
  }
}

export interface ExportDriverKardexPdfQuery {
  branchId?: string;
  driverId?: string;
  ciNumber?: string;
  ciComplement?: string;
  mobileUnitId?: string;
  mobileNumber?: string;
  movementType?: DriverKardexType;
  search?: string;
  fromDate?: string;
  toDate?: string;
}

export class ExportDriverKardexPdfUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly kardexRepo: KardexRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly pdfGenerator: KardexPdfGeneratorPort,
    private readonly systemSettingsRepo: SystemSettingsRepositoryPort,
    private readonly storage: MediaStoragePort,
  ) {}

  async execute(
    actor: User,
    query: ExportDriverKardexPdfQuery,
  ): Promise<KardexPdfExportResult> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const maxRows = getMaxRows();
    const maxRangeDays = getMaxRangeDays();
    const now = new Date();
    const todayStr = formatDateYmdBolivia(now);
    const driverId = query.driverId?.trim();
    const ciNumber = query.ciNumber?.trim();
    const appliedFilters: KardexPdfFilterTag[] = [];

    if (driverId || ciNumber) {
      const fromDate = parseDateBound(query.fromDate, 'from');
      const toDate = parseDateBound(query.toDate, 'to');
      if (fromDate && toDate && fromDate > toDate) {
        throw new ValidationDomainException(
          'La fecha inicial (fromDate) no puede ser mayor a la fecha final (toDate).',
        );
      }

      const found = driverId
        ? await this.driverRepo.findByUserId(driverId)
        : await this.driverRepo.findWithUserByCiNumber(
            ciNumber!,
            query.ciComplement,
          );

      if (!found) {
        throw new EntityNotFoundException('Conductor', driverId ?? ciNumber!);
      }

      if (
        actor.role === UserRole.BRANCH_ADMIN &&
        found.profile.branchId !== actor.branchId
      ) {
        throw new ForbiddenBranchScopeException(
          'No tienes permisos para exportar el kardex de conductores de otra sucursal.',
        );
      }

      const [activeUnit, branch, rows] = await Promise.all([
        this.mobileUnitRepo.findActiveByDriverId(found.user.id),
        this.branchRepo.findById(found.profile.branchId),
        this.kardexRepo.findDriverKardex({
          driverId: found.user.id,
          mobileUnitId: query.mobileUnitId,
          mobileNumber: query.mobileNumber?.trim() || undefined,
          movementType: query.movementType,
          fromDate,
          toDate,
          limit: maxRows + 1,
        }),
      ]);

      if (rows.length > maxRows) {
        throw new ValidationDomainException(
          `La consulta supera el máximo de ${maxRows} registros permitidos para exportar a PDF. Por favor aplique o reduzca el rango de fechas.`,
        );
      }

      const ciBase = found.profile.ciComplement
        ? `${found.profile.ciNumber}-${found.profile.ciComplement}`
        : found.profile.ciNumber;
      const ciFormatted = `${ciBase} ${found.profile.ciIssuedDept}`;
      const fullName = `${found.user.firstName} ${found.user.lastName}`.trim();

      appliedFilters.push({
        label: 'Conductor',
        value: `${fullName} (CI ${ciFormatted})`,
      });
      if (fromDate || toDate) {
        appliedFilters.push({
          label: 'Periodo',
          value: `${fromDate ? formatDateYmdBolivia(fromDate) : 'Inicio'} al ${toDate ? formatDateYmdBolivia(toDate) : 'Hoy'}`,
        });
      } else {
        appliedFilters.push({ label: 'Periodo', value: 'Historial completo' });
      }
      if (query.mobileNumber?.trim()) {
        appliedFilters.push({
          label: 'Móvil',
          value: `#${query.mobileNumber.trim()}`,
        });
      }
      if (query.movementType) {
        appliedFilters.push({
          label: 'Tipo',
          value:
            DRIVER_MOVEMENT_LABELS[query.movementType] ?? query.movementType,
        });
      }

      const branding = await resolvePdfBranding(
        this.systemSettingsRepo,
        this.storage,
      );

      const payload: DriverKardexPdfPayload = {
        companyName: branding.companyName,
        logoDataUrl: branding.logoDataUrl,
        branchLabel: branch
          ? `${branch.name} (${branch.departmentCode})`
          : 'Sucursal',
        generatedBy: `${actor.firstName} ${actor.lastName}`.trim(),
        generatedAtFormatted: formatBoliviaDateTime(now),
        mode: 'DRIVER',
        appliedFilters,
        driverHeader: {
          fullName,
          ciFormatted,
          phone: found.user.phone,
          email: found.user.email ?? '-',
          birthDate: found.profile.birthDate.toISOString().slice(0, 10),
          address: found.profile.address,
          affiliateTypeLabel: translateEnumValue(found.profile.affiliateType),
          verificationStatusLabel: translateEnumValue(
            found.profile.verificationStatus,
          ),
          statusLabel: translateEnumValue(found.user.status),
          currentMobileNumber: activeUnit?.mobileNumber ?? null,
          currentVehicleLabel: activeUnit
            ? `${activeUnit.vehiclePlate} (${activeUnit.vehicleBrandName} ${activeUnit.vehicleModelName})`
            : null,
        },
        rows: rows.map(mapDriverRowToPdf),
      };

      const buffer = await this.pdfGenerator.generateDriverKardexPdf(payload);
      const ciSlug = sanitizeFilenameSegment(ciBase);
      return {
        buffer,
        filename: `kardex-conductor-${ciSlug || 'detalle'}-${todayStr}.pdf`,
        rowCount: rows.length,
      };
    }

    // Modo Global / Historial por Móvil (siempre acotado a una sola sucursal)
    const scopedBranchId =
      actor.role === UserRole.ADMIN ? query.branchId?.trim() : actor.branchId!;
    if (!scopedBranchId) {
      throw new ValidationDomainException(
        'El parámetro branchId es obligatorio para exportar el kardex global de una sucursal.',
      );
    }

    const branch = await this.branchRepo.findById(scopedBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', scopedBranchId);
    }

    const { fromDate, toDate, defaulted } = resolveGlobalDateRange(
      query.fromDate,
      query.toDate,
      maxRangeDays,
    );

    const rows = await this.kardexRepo.findDriverKardex({
      branchId: scopedBranchId,
      mobileUnitId: query.mobileUnitId,
      mobileNumber: query.mobileNumber?.trim() || undefined,
      movementType: query.movementType,
      search: query.search?.trim() || undefined,
      fromDate,
      toDate,
      limit: maxRows + 1,
    });

    if (rows.length > maxRows) {
      throw new ValidationDomainException(
        `La consulta supera el máximo de ${maxRows} registros permitidos para exportar a PDF. Reduzca el rango de fechas o agregue un filtro adicional.`,
      );
    }

    appliedFilters.push({
      label: 'Periodo',
      value: `${formatDateYmdBolivia(fromDate)} al ${formatDateYmdBolivia(toDate)}${defaulted ? ` (últimos ${maxRangeDays} días)` : ''}`,
    });
    if (query.mobileNumber?.trim()) {
      appliedFilters.push({
        label: 'Móvil',
        value: `#${query.mobileNumber.trim()}`,
      });
    }
    if (query.movementType) {
      appliedFilters.push({
        label: 'Tipo',
        value: DRIVER_MOVEMENT_LABELS[query.movementType] ?? query.movementType,
      });
    }
    if (query.search?.trim()) {
      appliedFilters.push({ label: 'Búsqueda', value: query.search.trim() });
    }

    const branding = await resolvePdfBranding(
      this.systemSettingsRepo,
      this.storage,
    );

    const payload: DriverKardexPdfPayload = {
      companyName: branding.companyName,
      logoDataUrl: branding.logoDataUrl,
      branchLabel: `${branch.name} (${branch.departmentCode})`,
      generatedBy: `${actor.firstName} ${actor.lastName}`.trim(),
      generatedAtFormatted: formatBoliviaDateTime(now),
      mode: 'GLOBAL',
      appliedFilters,
      rows: rows.map(mapDriverRowToPdf),
    };

    const buffer = await this.pdfGenerator.generateDriverKardexPdf(payload);
    const mobileSlug = query.mobileNumber?.trim()
      ? `-movil-${sanitizeFilenameSegment(query.mobileNumber)}`
      : '';
    return {
      buffer,
      filename: `kardex-conductores${mobileSlug}-${todayStr}.pdf`,
      rowCount: rows.length,
    };
  }
}
