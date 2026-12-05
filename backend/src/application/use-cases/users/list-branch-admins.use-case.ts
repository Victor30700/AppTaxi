import { User } from '../../../domain/entities/user.entity';
import { UserRole, UserStatus } from '../../../domain/enums/user-role.enum';
import {
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import {
  BranchAdminCursor,
  UserRepositoryPort,
} from '../../../domain/ports/user-repository.port';
import { CursorPaginationMeta } from '../auth/auth-views';

export interface ListBranchAdminsQuery {
  branchId?: string;
  status?: UserStatus;
  search?: string;
  cursor?: string;
  limit?: number;
}

export interface BranchAdminListItemView {
  id: string;
  branchId: string;
  branchName: string;
  branchDepartmentCode: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  phoneCountryCode: string;
  phoneNumber: string;
  avatarUrl: string | null;
  status: string;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface PaginatedBranchAdminsView {
  data: BranchAdminListItemView[];
  pagination: CursorPaginationMeta;
}

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeCursor(rawCursor: string): BranchAdminCursor {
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

export class ListBranchAdminsUseCase {
  constructor(private readonly userRepo: UserRepositoryPort) {}

  async execute(
    actor: User,
    query: ListBranchAdminsQuery,
  ): Promise<PaginatedBranchAdminsView> {
    if (actor.role !== UserRole.ADMIN) {
      throw new ForbiddenBranchScopeException(
        'Solo el administrador general puede listar los administradores de sucursal.',
      );
    }

    const limit = Math.min(Math.max(query.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
    const decodedCursor = query.cursor?.trim()
      ? decodeCursor(query.cursor)
      : undefined;

    const rows = await this.userRepo.findBranchAdmins({
      branchId: query.branchId,
      status: query.status,
      search: query.search?.trim() || undefined,
      cursor: decodedCursor,
      limit: limit + 1,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodeCursor(lastRow.user.createdAt, lastRow.user.id)
        : null;

    return {
      data: pageRows.map(({ user, branchName, branchDepartmentCode }) => ({
        id: user.id,
        branchId: user.branchId!,
        branchName,
        branchDepartmentCode,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        phoneCountryCode: user.phoneCountryCode,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        status: user.status,
        mustChangePassword: user.mustChangePassword,
        lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
        createdAt: user.createdAt.toISOString(),
      })),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}
