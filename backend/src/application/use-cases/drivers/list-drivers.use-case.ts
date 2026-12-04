import { User } from '../../../domain/entities/user.entity';
import { UserRole, VerificationStatus } from '../../../domain/enums/user-role.enum';
import {
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import {
  DriverCursor,
  DriverProfileRepositoryPort,
} from '../../../domain/ports/driver-profile-repository.port';
import {
  PaginatedDriversView,
  toDriverListItemView,
} from '../auth/auth-views';

export interface ListDriversQuery {
  branchId?: string;
  verificationStatus?: VerificationStatus;
  onlyAvailable?: boolean;
  search?: string;
  cursor?: string;
  limit?: number;
}

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeDriverCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeDriverCursor(rawCursor: string): DriverCursor {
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

export class ListDriversUseCase {
  constructor(private readonly driverRepo: DriverProfileRepositoryPort) {}

  async execute(
    actor: User,
    query: ListDriversQuery,
  ): Promise<PaginatedDriversView> {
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
      ? decodeDriverCursor(query.cursor)
      : undefined;

    const rows = await this.driverRepo.findAll({
      branchId: scopedBranchId,
      verificationStatus: query.verificationStatus,
      onlyAvailable: query.onlyAvailable,
      search: query.search?.trim() || undefined,
      cursor: decodedCursor,
      limit: limit + 1,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodeDriverCursor(lastRow.profile.createdAt, lastRow.user.id)
        : null;

    return {
      data: pageRows.map(({ user, profile }) =>
        toDriverListItemView(user, profile),
      ),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}
