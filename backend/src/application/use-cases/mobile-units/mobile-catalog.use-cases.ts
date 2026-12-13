import { User } from '../../../domain/entities/user.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import {
  formatMobileRangeLabel,
  MobileGroupView,
  MobileTypeView,
  toMobileGroupView,
  toMobileTypeView,
} from './mobile-unit-views';

function validateRangePair(
  rangeStart: number | null | undefined,
  rangeEnd: number | null | undefined,
): { rangeStart: number | null; rangeEnd: number | null } {
  const hasStart = rangeStart !== undefined && rangeStart !== null;
  const hasEnd = rangeEnd !== undefined && rangeEnd !== null;

  if (hasStart !== hasEnd) {
    throw new ValidationDomainException(
      'Debes indicar tanto rangeStart como rangeEnd para configurar el rango de números del grupo (o enviar ambos en null para quitarlo).',
    );
  }

  if (!hasStart && !hasEnd) {
    return { rangeStart: null, rangeEnd: null };
  }

  if (
    !Number.isInteger(rangeStart) ||
    !Number.isInteger(rangeEnd) ||
    rangeStart! < 0 ||
    rangeEnd! < rangeStart!
  ) {
    throw new ValidationDomainException(
      'Rango de grupo inválido: rangeStart debe ser un entero >= 0 y rangeEnd debe ser >= rangeStart.',
    );
  }

  return { rangeStart: rangeStart!, rangeEnd: rangeEnd! };
}

export class ListMobileGroupsUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(): Promise<MobileGroupView[]> {
    const groups = await this.mobileUnitRepo.findAllGroups();
    return groups.map(toMobileGroupView);
  }
}

export class CreateMobileGroupUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(input: {
    code: string;
    name?: string;
    rangeStart?: number | null;
    rangeEnd?: number | null;
  }): Promise<MobileGroupView> {
    const normalizedCode = input.code.trim().toUpperCase();
    if (!normalizedCode || normalizedCode.length > 20) {
      throw new ValidationDomainException(
        'El código del grupo es obligatorio (máximo 20 caracteres).',
      );
    }

    const existing = await this.mobileUnitRepo.findGroupByCode(normalizedCode);
    if (existing) {
      throw new ConflictDomainException(
        `Ya existe el grupo con código "${existing.code}".`,
      );
    }

    const { rangeStart, rangeEnd } = validateRangePair(
      input.rangeStart,
      input.rangeEnd,
    );

    if (rangeStart !== null && rangeEnd !== null) {
      const overlap = await this.mobileUnitRepo.findOverlappingGroupRange(
        rangeStart,
        rangeEnd,
      );
      if (overlap) {
        const label = formatMobileRangeLabel(
          overlap.rangeStart,
          overlap.rangeEnd,
        );
        throw new ConflictDomainException(
          `El rango ${formatMobileRangeLabel(rangeStart, rangeEnd)} se sobrepone con ${overlap.name} (${label}).`,
        );
      }
    }

    const finalName = input.name?.trim() || `Grupo ${normalizedCode}`;
    const created = await this.mobileUnitRepo.createGroup(
      normalizedCode,
      finalName,
      rangeStart,
      rangeEnd,
    );
    return toMobileGroupView(created);
  }
}

export class UpdateMobileGroupUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(
    id: string,
    input: {
      name?: string;
      rangeStart?: number | null;
      rangeEnd?: number | null;
      isActive?: boolean;
    },
  ): Promise<MobileGroupView> {
    const existing = await this.mobileUnitRepo.findGroupById(id);
    if (!existing) {
      throw new EntityNotFoundException('Grupo de móvil', id);
    }

    const nextRangeStart =
      input.rangeStart !== undefined ? input.rangeStart : existing.rangeStart;
    const nextRangeEnd =
      input.rangeEnd !== undefined ? input.rangeEnd : existing.rangeEnd;

    const validatedRange = validateRangePair(nextRangeStart, nextRangeEnd);
    const nextIsActive = input.isActive ?? existing.isActive;

    if (
      nextIsActive &&
      validatedRange.rangeStart !== null &&
      validatedRange.rangeEnd !== null
    ) {
      const overlap = await this.mobileUnitRepo.findOverlappingGroupRange(
        validatedRange.rangeStart,
        validatedRange.rangeEnd,
        existing.id,
      );
      if (overlap) {
        const label = formatMobileRangeLabel(
          overlap.rangeStart,
          overlap.rangeEnd,
        );
        throw new ConflictDomainException(
          `El rango ${formatMobileRangeLabel(validatedRange.rangeStart, validatedRange.rangeEnd)} se sobrepone con ${overlap.name} (${label}).`,
        );
      }
    }

    const updated = await this.mobileUnitRepo.updateGroup(id, {
      name: input.name !== undefined ? input.name.trim() : undefined,
      rangeStart:
        input.rangeStart !== undefined ? validatedRange.rangeStart : undefined,
      rangeEnd:
        input.rangeEnd !== undefined ? validatedRange.rangeEnd : undefined,
      isActive: input.isActive,
    });

    if (!updated) {
      throw new EntityNotFoundException('Grupo de móvil', id);
    }
    return toMobileGroupView(updated);
  }
}

export class ListMobileTypesUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(): Promise<MobileTypeView[]> {
    const types = await this.mobileUnitRepo.findAllTypes();
    return types.map(toMobileTypeView);
  }
}

export class CreateMobileTypeUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(name: string, description?: string): Promise<MobileTypeView> {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new ValidationDomainException(
        'El nombre del tipo de móvil es obligatorio.',
      );
    }

    const existing = await this.mobileUnitRepo.findTypeByName(trimmed);
    if (existing) {
      throw new ConflictDomainException(
        `Ya existe el tipo de móvil "${existing.name}".`,
      );
    }

    const created = await this.mobileUnitRepo.createType(
      trimmed,
      description?.trim() || null,
    );
    return toMobileTypeView(created);
  }
}

export interface AvailableMobileNumbersResult {
  branchId: string;
  group: MobileGroupView | null;
  from: number;
  to: number;
  occupiedNumbers: string[];
  availableNumbers: string[];
}

export class GetAvailableMobileNumbersUseCase {
  constructor(
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    params: { branchId?: string; groupId?: string; from?: number; to?: number },
  ): Promise<AvailableMobileNumbersResult> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!params.branchId) {
        throw new ForbiddenBranchScopeException(
          'El administrador general debe especificar el branchId para consultar números disponibles.',
        );
      }
      targetBranchId = params.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      if (params.branchId && params.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No puedes consultar números de móvil de otra sucursal.',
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

    let resolvedGroup: MobileGroupView | null = null;
    let defaultFrom = 1;
    let defaultTo = 100;

    if (params.groupId) {
      const group = await this.mobileUnitRepo.findGroupById(params.groupId);
      if (!group || !group.isActive) {
        throw new EntityNotFoundException('Grupo de móvil', params.groupId);
      }
      resolvedGroup = toMobileGroupView(group);
      if (group.rangeStart !== null && group.rangeEnd !== null) {
        defaultFrom = group.rangeStart;
        defaultTo = group.rangeEnd;
      }
    }

    const from = params.from ?? defaultFrom;
    const to = params.to ?? defaultTo;
    if (from < 0 || to < from || to - from > 500) {
      throw new ValidationDomainException(
        'Rango inválido: "from" debe ser >= 0, "to" >= "from" y el rango máximo es de 500 números.',
      );
    }

    const occupiedNumbers =
      await this.mobileUnitRepo.findActiveNumbersByBranch(targetBranchId);
    const occupiedSet = new Set(
      occupiedNumbers.map((num) => {
        const parsed = Number(num);
        return Number.isInteger(parsed) && /^\d+$/.test(num.trim())
          ? String(parsed)
          : num.trim().toUpperCase();
      }),
    );

    const availableNumbers: string[] = [];
    for (let n = from; n <= to; n += 1) {
      if (!occupiedSet.has(String(n))) {
        availableNumbers.push(String(n));
      }
    }

    return {
      branchId: targetBranchId,
      group: resolvedGroup,
      from,
      to,
      occupiedNumbers,
      availableNumbers,
    };
  }
}
