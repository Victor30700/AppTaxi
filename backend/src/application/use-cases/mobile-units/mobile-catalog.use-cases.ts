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
  MobileGroupView,
  MobileTypeView,
  toMobileGroupView,
  toMobileTypeView,
} from './mobile-unit-views';

export class ListMobileGroupsUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(): Promise<MobileGroupView[]> {
    const groups = await this.mobileUnitRepo.findAllGroups();
    return groups.map(toMobileGroupView);
  }
}

export class CreateMobileGroupUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(code: string, name?: string): Promise<MobileGroupView> {
    const normalizedCode = code.trim().toUpperCase();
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

    const finalName = name?.trim() || `Grupo ${normalizedCode}`;
    const created = await this.mobileUnitRepo.createGroup(
      normalizedCode,
      finalName,
    );
    return toMobileGroupView(created);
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
    params: { branchId?: string; from?: number; to?: number },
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

    const from = params.from ?? 1;
    const to = params.to ?? 100;
    if (from < 1 || to < from || to - from > 500) {
      throw new ValidationDomainException(
        'Rango inválido: "from" debe ser >= 1, "to" >= "from" y el rango máximo es de 500 números.',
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
      from,
      to,
      occupiedNumbers,
      availableNumbers,
    };
  }
}
