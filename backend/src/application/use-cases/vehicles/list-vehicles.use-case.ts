import { User } from '../../../domain/entities/user.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import {
  VehicleCursor,
  VehicleRepositoryPort,
} from '../../../domain/ports/vehicle-repository.port';
import {
  PaginatedVehiclesView,
  toVehicleListItemView,
  toVehicleView,
  VehicleView,
} from './vehicle-views';

export interface ListVehiclesQuery {
  branchId?: string;
  status?: VehicleStatus;
  onlyAvailable?: boolean;
  brandId?: string;
  modelId?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeVehicleCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeVehicleCursor(rawCursor: string): VehicleCursor {
  try {
    const decoded = JSON.parse(
      Buffer.from(rawCursor.trim(), 'base64url').toString('utf8'),
    ) as { createdAt?: unknown; id?: unknown };

    if (
      typeof decoded.createdAt !== 'string' ||
      typeof decoded.id !== 'string' ||
      !UUID_REGEX.test(decoded.id)
    ) {
      throw new Error('Malformed cursor payload');
    }

    const createdAt = new Date(decoded.createdAt);
    if (Number.isNaN(createdAt.getTime())) {
      throw new Error('Invalid cursor date');
    }

    return { createdAt, id: decoded.id };
  } catch {
    throw new ValidationDomainException(
      'El token cursor de paginación es inválido o está corrupto.',
    );
  }
}

export class ListVehiclesUseCase {
  constructor(private readonly vehicleRepo: VehicleRepositoryPort) {}

  async execute(
    actor: User,
    query: ListVehiclesQuery,
  ): Promise<PaginatedVehiclesView> {
    let scopedBranchId: string | undefined;

    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const decodedCursor = query.cursor?.trim()
      ? decodeVehicleCursor(query.cursor)
      : undefined;

    const rows = await this.vehicleRepo.findAll({
      branchId: scopedBranchId,
      status: query.status,
      onlyAvailable: query.onlyAvailable,
      brandId: query.brandId,
      modelId: query.modelId,
      search: query.search?.trim() || undefined,
      cursor: decodedCursor,
      limit: limit + 1,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodeVehicleCursor(lastRow.createdAt, lastRow.id)
        : null;

    return {
      data: pageRows.map(toVehicleListItemView),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}

export class GetVehicleDetailUseCase {
  constructor(private readonly vehicleRepo: VehicleRepositoryPort) {}

  async execute(actor: User, vehicleId: string): Promise<VehicleView> {
    const vehicle = await this.vehicleRepo.findById(vehicleId);
    if (!vehicle) {
      throw new EntityNotFoundException('Vehículo', vehicleId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      vehicle.branchId === actor.branchId;

    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    return toVehicleView(vehicle);
  }
}
