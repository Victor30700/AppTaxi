import { User } from '../../../domain/entities/user.entity';
import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import {
  KardexRepositoryPort,
  VehicleKardexCursor,
} from '../../../domain/ports/kardex-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import { plateComparisonKey } from '../../../domain/value-objects/vehicle-plate.vo';
import {
  PaginatedVehicleKardexView,
  toVehicleKardexItemView,
  VehicleKardexByPlateView,
} from './kardex-views';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function encodeVehicleKardexCursor(eventDate: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ eventDate: eventDate.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeVehicleKardexCursor(rawCursor: string): VehicleKardexCursor {
  try {
    const decoded = JSON.parse(
      Buffer.from(rawCursor.trim(), 'base64url').toString('utf8'),
    ) as { eventDate?: unknown; id?: unknown };

    if (
      typeof decoded.eventDate !== 'string' ||
      typeof decoded.id !== 'string' ||
      !UUID_REGEX.test(decoded.id)
    ) {
      throw new Error('Malformed cursor payload');
    }

    const eventDate = new Date(decoded.eventDate);
    if (Number.isNaN(eventDate.getTime())) {
      throw new Error('Invalid cursor date');
    }

    return { eventDate, id: decoded.id };
  } catch {
    throw new ValidationDomainException(
      'El token cursor de paginación es inválido o está corrupto.',
    );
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

export interface ListVehicleKardexQuery {
  branchId?: string;
  plate?: string;
  brandModel?: string;
  reason?: string;
  movementType?: VehicleKardexType;
  fromDate?: string;
  toDate?: string;
  cursor?: string;
  limit?: number;
}

export class ListVehicleKardexUseCase {
  constructor(private readonly kardexRepo: KardexRepositoryPort) {}

  async execute(
    actor: User,
    query: ListVehicleKardexQuery,
  ): Promise<PaginatedVehicleKardexView> {
    let scopedBranchId: string | undefined;
    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const fromDate = parseDateBound(query.fromDate, 'from');
    const toDate = parseDateBound(query.toDate, 'to');
    if (fromDate && toDate && fromDate > toDate) {
      throw new ValidationDomainException(
        'La fecha inicial (fromDate) no puede ser mayor a la fecha final (toDate).',
      );
    }

    const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const decodedCursor = query.cursor?.trim()
      ? decodeVehicleKardexCursor(query.cursor)
      : undefined;

    const rows = await this.kardexRepo.findVehicleKardex({
      branchId: scopedBranchId,
      plate: query.plate?.trim() || undefined,
      brandModel: query.brandModel?.trim() || undefined,
      reason: query.reason?.trim() || undefined,
      movementType: query.movementType,
      fromDate,
      toDate,
      cursor: decodedCursor,
      limit: limit + 1,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodeVehicleKardexCursor(lastRow.eventDate, lastRow.id)
        : null;

    return {
      data: pageRows.map(toVehicleKardexItemView),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}

export interface VehicleKardexByPlateQuery {
  plate: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string;
  limit?: number;
}

export class GetVehicleKardexByPlateUseCase {
  constructor(
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly kardexRepo: KardexRepositoryPort,
  ) {}

  async execute(
    actor: User,
    query: VehicleKardexByPlateQuery,
  ): Promise<VehicleKardexByPlateView> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const plateKey = plateComparisonKey(query.plate ?? '');
    if (!plateKey) {
      throw new ValidationDomainException(
        'La placa es obligatoria para consultar el kardex de un vehículo.',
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
      throw new EntityNotFoundException('Vehículo', query.plate.trim());
    }

    if (
      actor.role === UserRole.BRANCH_ADMIN &&
      vehicle.branchId !== actor.branchId
    ) {
      throw new ForbiddenBranchScopeException(
        'No tienes permisos para consultar el kardex de vehículos de otra sucursal.',
      );
    }

    const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const decodedCursor = query.cursor?.trim()
      ? decodeVehicleKardexCursor(query.cursor)
      : undefined;

    const [activeUnit, rows] = await Promise.all([
      this.mobileUnitRepo.findActiveByVehicleId(vehicle.id),
      this.kardexRepo.findVehicleKardex({
        vehicleId: vehicle.id,
        fromDate,
        toDate,
        cursor: decodedCursor,
        limit: limit + 1,
      }),
    ]);

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodeVehicleKardexCursor(lastRow.eventDate, lastRow.id)
        : null;

    return {
      vehicle: {
        id: vehicle.id,
        plate: vehicle.plate,
        brandName: vehicle.brandName,
        modelName: vehicle.modelName,
        year: vehicle.year,
        color: vehicle.color,
        status: vehicle.status,
        plateVerificationStatus: vehicle.plateVerificationStatus,
        isAssigned: vehicle.isAssigned,
      },
      currentAssignment: activeUnit
        ? {
            mobileUnitId: activeUnit.id,
            mobileNumber: activeUnit.mobileNumber,
            driver: {
              id: activeUnit.driverId,
              fullName:
                `${activeUnit.driverFirstName} ${activeUnit.driverLastName}`.trim(),
            },
          }
        : null,
      data: pageRows.map(toVehicleKardexItemView),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}
