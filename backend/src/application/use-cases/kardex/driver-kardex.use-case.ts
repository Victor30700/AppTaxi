import { User } from '../../../domain/entities/user.entity';
import { DriverKardexType } from '../../../domain/enums/kardex.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import {
  KardexRepositoryPort,
  VehicleKardexCursor,
} from '../../../domain/ports/kardex-repository.port';
import { MediaStoragePort } from '../../../domain/ports/media-storage.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import {
  DriverKardexByDriverView,
  PaginatedDriverKardexView,
  toDriverKardexItemView,
} from './kardex-views';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function encodeKardexCursor(eventDate: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ eventDate: eventDate.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeKardexCursor(rawCursor: string): VehicleKardexCursor {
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

export interface ListDriverKardexQuery {
  branchId?: string;
  driverId?: string;
  mobileUnitId?: string;
  mobileNumber?: string;
  movementType?: DriverKardexType;
  search?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string;
  limit?: number;
}

export class ListDriverKardexUseCase {
  constructor(
    private readonly kardexRepo: KardexRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
  ) {}

  async execute(
    actor: User,
    query: ListDriverKardexQuery,
  ): Promise<PaginatedDriverKardexView> {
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
      ? decodeKardexCursor(query.cursor)
      : undefined;

    const rows = await this.kardexRepo.findDriverKardex({
      branchId: scopedBranchId,
      driverId: query.driverId,
      mobileUnitId: query.mobileUnitId,
      mobileNumber: query.mobileNumber?.trim() || undefined,
      movementType: query.movementType,
      search: query.search?.trim() || undefined,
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
        ? encodeKardexCursor(lastRow.eventDate, lastRow.id)
        : null;

    const data = await Promise.all(
      pageRows.map(async (row) => {
        const [previousDocumentUrl, newDocumentUrl] = await Promise.all([
          row.previousDocument
            ? this.mediaStorage.getSignedDriverDocumentUrl(
                row.previousDocument.storagePath,
              )
            : Promise.resolve(null),
          row.newDocument
            ? this.mediaStorage.getSignedDriverDocumentUrl(
                row.newDocument.storagePath,
              )
            : Promise.resolve(null),
        ]);
        return toDriverKardexItemView(row, {
          previousDocumentUrl,
          newDocumentUrl,
        });
      }),
    );

    return {
      data,
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}

export interface DriverKardexByDriverQuery {
  driverId?: string;
  ciNumber?: string;
  ciComplement?: string;
  fromDate?: string;
  toDate?: string;
  cursor?: string;
  limit?: number;
}

export class GetDriverKardexByDriverUseCase {
  constructor(
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly kardexRepo: KardexRepositoryPort,
    private readonly mediaStorage: MediaStoragePort,
  ) {}

  async execute(
    actor: User,
    query: DriverKardexByDriverQuery,
  ): Promise<DriverKardexByDriverView> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const driverId = query.driverId?.trim();
    const ciNumber = query.ciNumber?.trim();
    if (!driverId && !ciNumber) {
      throw new ValidationDomainException(
        'Debes enviar driverId o ciNumber para consultar el kardex de un conductor.',
      );
    }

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
        'No tienes permisos para consultar el kardex de conductores de otra sucursal.',
      );
    }

    const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const decodedCursor = query.cursor?.trim()
      ? decodeKardexCursor(query.cursor)
      : undefined;

    const [activeUnit, rows] = await Promise.all([
      this.mobileUnitRepo.findActiveByDriverId(found.user.id),
      this.kardexRepo.findDriverKardex({
        driverId: found.user.id,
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
        ? encodeKardexCursor(lastRow.eventDate, lastRow.id)
        : null;

    const data = await Promise.all(
      pageRows.map(async (row) => {
        const [previousDocumentUrl, newDocumentUrl] = await Promise.all([
          row.previousDocument
            ? this.mediaStorage.getSignedDriverDocumentUrl(
                row.previousDocument.storagePath,
              )
            : Promise.resolve(null),
          row.newDocument
            ? this.mediaStorage.getSignedDriverDocumentUrl(
                row.newDocument.storagePath,
              )
            : Promise.resolve(null),
        ]);
        return toDriverKardexItemView(row, {
          previousDocumentUrl,
          newDocumentUrl,
        });
      }),
    );

    const ciBase = found.profile.ciComplement
      ? `${found.profile.ciNumber}-${found.profile.ciComplement}`
      : found.profile.ciNumber;

    return {
      driver: {
        id: found.user.id,
        firstName: found.user.firstName,
        lastName: found.user.lastName,
        fullName: `${found.user.firstName} ${found.user.lastName}`.trim(),
        email: found.user.email,
        phone: found.user.phone,
        ciFormatted: `${ciBase} ${found.profile.ciIssuedDept}`,
        birthDate: found.profile.birthDate.toISOString().slice(0, 10),
        address: found.profile.address,
        affiliateType: found.profile.affiliateType,
        verificationStatus: found.profile.verificationStatus,
        status: found.user.status,
      },
      currentAssignment: activeUnit
        ? {
            mobileUnitId: activeUnit.id,
            mobileNumber: activeUnit.mobileNumber,
            vehicle: {
              id: activeUnit.vehicleId,
              plate: activeUnit.vehiclePlate,
              brandName: activeUnit.vehicleBrandName,
              modelName: activeUnit.vehicleModelName,
            },
          }
        : null,
      data,
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}
