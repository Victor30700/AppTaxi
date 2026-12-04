import { Partner } from '../../../domain/entities/partner.entity';
import { User } from '../../../domain/entities/user.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import {
  PartnerCursor,
  PartnerRepositoryPort,
} from '../../../domain/ports/partner-repository.port';
import { PhoneNumber } from '../../../domain/value-objects/phone-number.vo';

const DEFAULT_PARTNERS_LIMIT = 25;
const MAX_PARTNERS_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodePartnerCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodePartnerCursor(rawCursor: string): PartnerCursor {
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

export interface PartnerCursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedPartnersView {
  data: PartnerView[];
  pagination: PartnerCursorPaginationMeta;
}

export interface PartnerView {
  id: string;
  branchId: string;
  firstName: string;
  lastName: string;
  fullName: string;
  phone: string;
  phoneCountryCode: string;
  phoneNumber: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export function toPartnerView(partner: Partner): PartnerView {
  return {
    id: partner.id,
    branchId: partner.branchId,
    firstName: partner.firstName,
    lastName: partner.lastName,
    fullName: partner.fullName,
    phone: partner.phone,
    phoneCountryCode: partner.phoneCountryCode,
    phoneNumber: partner.phoneNumber,
    entryDate: partner.entryDate.toISOString().slice(0, 10),
    affiliateType: partner.affiliateType,
    isActive: partner.isActive,
    createdAt: partner.createdAt.toISOString(),
    updatedAt: partner.updatedAt.toISOString(),
  };
}

export interface RegisterPartnerCommand {
  branchId?: string;
  firstName: string;
  lastName: string;
  phoneCountryCode?: string;
  phone: string;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export class RegisterPartnerUseCase {
  constructor(
    private readonly partnerRepo: PartnerRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    command: RegisterPartnerCommand,
  ): Promise<PartnerView> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!command.branchId) {
        throw new ForbiddenBranchScopeException(
          'El administrador general debe especificar el branchId del socio.',
        );
      }
      targetBranchId = command.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      if (command.branchId && command.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No puedes registrar socios en otra sucursal.',
        );
      }
      targetBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const branch = await this.branchRepo.findById(targetBranchId);
    if (!branch) {
      throw new EntityNotFoundException('Sucursal', targetBranchId);
    }

    const normalizedPhone = PhoneNumber.parse(
      command.phone,
      command.phoneCountryCode,
    ).e164;
    const existing = await this.partnerRepo.findByBranchAndPhone(
      targetBranchId,
      normalizedPhone,
    );
    if (existing) {
      throw new ConflictDomainException(
        'Ya existe un socio registrado con ese número de celular en esta sucursal.',
      );
    }

    const entryDate = new Date(command.entryDate);
    if (Number.isNaN(entryDate.getTime())) {
      throw new ValidationDomainException('Fecha de ingreso inválida.');
    }

    const created = await this.partnerRepo.create({
      branchId: targetBranchId,
      firstName: command.firstName.trim(),
      lastName: command.lastName.trim(),
      phone: normalizedPhone,
      entryDate,
      affiliateType: command.affiliateType,
    });

    return toPartnerView(created);
  }
}

export interface ListPartnersQuery {
  branchId?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
  search?: string;
  cursor?: string;
  limit?: number;
}

export class ListPartnersUseCase {
  constructor(private readonly partnerRepo: PartnerRepositoryPort) {}

  async execute(
    actor: User,
    query: ListPartnersQuery,
  ): Promise<PaginatedPartnersView> {
    let scopedBranchId: string | undefined;
    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const limit = Math.min(
      Math.max(query.limit ?? DEFAULT_PARTNERS_LIMIT, 1),
      MAX_PARTNERS_LIMIT,
    );
    const decodedCursor = query.cursor?.trim()
      ? decodePartnerCursor(query.cursor)
      : undefined;

    const rows = await this.partnerRepo.findAll({
      branchId: scopedBranchId,
      affiliateType: query.affiliateType,
      isActive: query.isActive,
      search: query.search?.trim() || undefined,
      cursor: decodedCursor,
      limit: limit + 1,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const lastRow = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && lastRow
        ? encodePartnerCursor(lastRow.createdAt, lastRow.id)
        : null;

    return {
      data: pageRows.map(toPartnerView),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
  }
}

export class GetPartnerDetailUseCase {
  constructor(private readonly partnerRepo: PartnerRepositoryPort) {}

  async execute(actor: User, partnerId: string): Promise<PartnerView> {
    const partner = await this.partnerRepo.findById(partnerId);
    if (!partner) {
      throw new EntityNotFoundException('Socio', partnerId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      partner.branchId === actor.branchId;
    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    return toPartnerView(partner);
  }
}

export interface UpdatePartnerCommand {
  firstName?: string;
  lastName?: string;
  phoneCountryCode?: string;
  phone?: string;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
}

export class UpdatePartnerUseCase {
  constructor(private readonly partnerRepo: PartnerRepositoryPort) {}

  async execute(
    actor: User,
    partnerId: string,
    command: UpdatePartnerCommand,
  ): Promise<PartnerView> {
    const existing = await this.partnerRepo.findById(partnerId);
    if (!existing) {
      throw new EntityNotFoundException('Socio', partnerId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId === actor.branchId;
    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    if (command.phoneCountryCode !== undefined && command.phone === undefined) {
      throw new ValidationDomainException(
        'Debes enviar el campo phone junto con phoneCountryCode.',
      );
    }

    let normalizedPhone: string | undefined;
    if (command.phone !== undefined) {
      normalizedPhone = PhoneNumber.parse(
        command.phone,
        command.phoneCountryCode,
      ).e164;
      const duplicate = await this.partnerRepo.findByBranchAndPhone(
        existing.branchId,
        normalizedPhone,
      );
      if (duplicate && duplicate.id !== partnerId) {
        throw new ConflictDomainException(
          'Ya existe otro socio registrado con ese número de celular en esta sucursal.',
        );
      }
    }

    let parsedEntryDate: Date | undefined;
    if (command.entryDate !== undefined) {
      parsedEntryDate = new Date(command.entryDate);
      if (Number.isNaN(parsedEntryDate.getTime())) {
        throw new ValidationDomainException('Fecha de ingreso inválida.');
      }
    }

    const updated = await this.partnerRepo.update(partnerId, {
      firstName: command.firstName?.trim(),
      lastName: command.lastName?.trim(),
      phone: normalizedPhone,
      entryDate: parsedEntryDate,
      affiliateType: command.affiliateType,
      isActive: command.isActive,
    });

    return toPartnerView(updated);
  }
}
