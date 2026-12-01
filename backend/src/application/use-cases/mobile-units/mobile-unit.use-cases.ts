import { User } from '../../../domain/entities/user.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import { UserRole } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import { DriverProfileRepositoryPort } from '../../../domain/ports/driver-profile-repository.port';
import { MobileUnitRepositoryPort } from '../../../domain/ports/mobile-unit-repository.port';
import { PartnerRepositoryPort } from '../../../domain/ports/partner-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import { MobileUnitView, toMobileUnitView } from './mobile-unit-views';

function normalizeMobileNumber(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned.length > 20) {
    throw new ValidationDomainException(
      'El número de móvil es obligatorio (máximo 20 caracteres).',
    );
  }
  return cleaned;
}

export interface CreateMobileUnitCommand {
  branchId?: string;
  mobileNumber: string;
  driverId: string;
  vehicleId: string;
  groupId: string;
  mobileTypeId: string;
  driverIsOwner: boolean;
  ownerPartnerId?: string | null;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
}

export class CreateMobileUnitUseCase {
  constructor(
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly partnerRepo: PartnerRepositoryPort,
  ) {}

  async execute(
    actor: User,
    command: CreateMobileUnitCommand,
  ): Promise<MobileUnitView> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!command.branchId) {
        throw new ForbiddenBranchScopeException(
          'El administrador general debe especificar el branchId del móvil.',
        );
      }
      targetBranchId = command.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      if (command.branchId && command.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No puedes registrar móviles en otra sucursal.',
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

    const mobileNumber = normalizeMobileNumber(command.mobileNumber);
    const existingNumber =
      await this.mobileUnitRepo.findActiveByBranchAndNumber(
        targetBranchId,
        mobileNumber,
      );
    if (existingNumber) {
      throw new ConflictDomainException(
        `El número de móvil "${mobileNumber}" ya está ocupado en esta sucursal.`,
      );
    }

    const driver = await this.driverRepo.findByUserId(command.driverId);
    if (!driver) {
      throw new EntityNotFoundException('Conductor', command.driverId);
    }
    if (driver.profile.branchId !== targetBranchId) {
      throw new ValidationDomainException(
        'El conductor seleccionado no pertenece a esta sucursal.',
      );
    }
    if (!driver.user.isActive()) {
      throw new ValidationDomainException(
        'El conductor seleccionado no se encuentra activo.',
      );
    }
    if (await this.mobileUnitRepo.findActiveByDriverId(command.driverId)) {
      throw new ConflictDomainException(
        'El conductor ya tiene un móvil activo asignado.',
      );
    }

    const vehicle = await this.vehicleRepo.findById(command.vehicleId);
    if (!vehicle) {
      throw new EntityNotFoundException('Vehículo', command.vehicleId);
    }
    if (vehicle.branchId !== targetBranchId) {
      throw new ValidationDomainException(
        'El vehículo seleccionado no pertenece a esta sucursal.',
      );
    }
    if (vehicle.status !== VehicleStatus.ACTIVE) {
      throw new ValidationDomainException(
        'El vehículo seleccionado no se encuentra en estado ACTIVE.',
      );
    }
    if (
      vehicle.isAssigned ||
      (await this.mobileUnitRepo.findActiveByVehicleId(command.vehicleId))
    ) {
      throw new ConflictDomainException(
        'El vehículo seleccionado ya está asignado a otro móvil activo.',
      );
    }

    const group = await this.mobileUnitRepo.findGroupById(command.groupId);
    if (!group || !group.isActive) {
      throw new EntityNotFoundException('Grupo de móvil', command.groupId);
    }

    const mobileType = await this.mobileUnitRepo.findTypeById(
      command.mobileTypeId,
    );
    if (!mobileType || !mobileType.isActive) {
      throw new EntityNotFoundException('Tipo de móvil', command.mobileTypeId);
    }

    let ownerPartnerId: string | null = null;
    if (!command.driverIsOwner) {
      if (!command.ownerPartnerId) {
        throw new ValidationDomainException(
          'Debes seleccionar un socio propietario (ownerPartnerId) cuando driverIsOwner es false.',
        );
      }
      const partner = await this.partnerRepo.findById(command.ownerPartnerId);
      if (!partner || !partner.isActive) {
        throw new EntityNotFoundException('Socio', command.ownerPartnerId);
      }
      if (partner.branchId !== targetBranchId) {
        throw new ValidationDomainException(
          'El socio seleccionado no pertenece a esta sucursal.',
        );
      }
      ownerPartnerId = partner.id;
    }

    const entryDate = new Date(command.entryDate);
    if (Number.isNaN(entryDate.getTime())) {
      throw new ValidationDomainException('Fecha de ingreso inválida.');
    }

    const created = await this.mobileUnitRepo.create({
      branchId: targetBranchId,
      mobileNumber,
      driverId: driver.user.id,
      vehicleId: vehicle.id,
      groupId: group.id,
      mobileTypeId: mobileType.id,
      driverIsOwner: command.driverIsOwner,
      ownerPartnerId,
      entryDate,
      affiliateType: command.affiliateType,
    });

    return toMobileUnitView(created);
  }
}

export interface ListMobileUnitsQuery {
  branchId?: string;
  groupId?: string;
  mobileTypeId?: string;
  isActive?: boolean;
  search?: string;
  limit?: number;
}

export class ListMobileUnitsUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(
    actor: User,
    query: ListMobileUnitsQuery,
  ): Promise<MobileUnitView[]> {
    let scopedBranchId: string | undefined;
    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const units = await this.mobileUnitRepo.findAll({
      branchId: scopedBranchId,
      groupId: query.groupId,
      mobileTypeId: query.mobileTypeId,
      isActive: query.isActive,
      search: query.search?.trim() || undefined,
      limit: query.limit,
    });

    return units.map(toMobileUnitView);
  }
}

export class GetMobileUnitDetailUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(actor: User, mobileUnitId: string): Promise<MobileUnitView> {
    const unit = await this.mobileUnitRepo.findById(mobileUnitId);
    if (!unit) {
      throw new EntityNotFoundException('Móvil', mobileUnitId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN && unit.branchId === actor.branchId;
    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    return toMobileUnitView(unit);
  }
}

export interface UpdateMobileUnitCommand {
  mobileNumber?: string;
  driverId?: string;
  vehicleId?: string;
  groupId?: string;
  mobileTypeId?: string;
  driverIsOwner?: boolean;
  ownerPartnerId?: string | null;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
}

export class UpdateMobileUnitUseCase {
  constructor(
    private readonly mobileUnitRepo: MobileUnitRepositoryPort,
    private readonly driverRepo: DriverProfileRepositoryPort,
    private readonly vehicleRepo: VehicleRepositoryPort,
    private readonly partnerRepo: PartnerRepositoryPort,
  ) {}

  async execute(
    actor: User,
    mobileUnitId: string,
    command: UpdateMobileUnitCommand,
  ): Promise<MobileUnitView> {
    const existing = await this.mobileUnitRepo.findById(mobileUnitId);
    if (!existing) {
      throw new EntityNotFoundException('Móvil', mobileUnitId);
    }

    const isAdmin = actor.role === UserRole.ADMIN;
    const isSameBranchAdmin =
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId === actor.branchId;
    if (!isAdmin && !isSameBranchAdmin) {
      throw new ForbiddenBranchScopeException();
    }

    const nextIsActive = command.isActive ?? existing.isActive;
    const nextMobileNumber =
      command.mobileNumber !== undefined
        ? normalizeMobileNumber(command.mobileNumber)
        : existing.mobileNumber;

    if (nextIsActive) {
      const sameNum = await this.mobileUnitRepo.findActiveByBranchAndNumber(
        existing.branchId,
        nextMobileNumber,
      );
      if (sameNum && sameNum.id !== mobileUnitId) {
        throw new ConflictDomainException(
          `El número de móvil "${nextMobileNumber}" ya está ocupado en esta sucursal.`,
        );
      }
    }

    const nextDriverId = command.driverId ?? existing.driverId;
    if (command.driverId !== undefined || (nextIsActive && !existing.isActive)) {
      const driver = await this.driverRepo.findByUserId(nextDriverId);
      if (!driver) {
        throw new EntityNotFoundException('Conductor', nextDriverId);
      }
      if (driver.profile.branchId !== existing.branchId) {
        throw new ValidationDomainException(
          'El conductor no pertenece a la sucursal del móvil.',
        );
      }
      if (nextIsActive) {
        const activeDriverUnit =
          await this.mobileUnitRepo.findActiveByDriverId(nextDriverId);
        if (activeDriverUnit && activeDriverUnit.id !== mobileUnitId) {
          throw new ConflictDomainException(
            'El conductor ya tiene otro móvil activo asignado.',
          );
        }
      }
    }

    const nextVehicleId = command.vehicleId ?? existing.vehicleId;
    if (command.vehicleId !== undefined || (nextIsActive && !existing.isActive)) {
      const vehicle = await this.vehicleRepo.findById(nextVehicleId);
      if (!vehicle) {
        throw new EntityNotFoundException('Vehículo', nextVehicleId);
      }
      if (vehicle.branchId !== existing.branchId) {
        throw new ValidationDomainException(
          'El vehículo no pertenece a la sucursal del móvil.',
        );
      }
      if (nextIsActive && vehicle.status !== VehicleStatus.ACTIVE) {
        throw new ValidationDomainException(
          'El vehículo debe estar en estado ACTIVE para asignarse a un móvil activo.',
        );
      }
      if (nextIsActive) {
        const activeVehicleUnit =
          await this.mobileUnitRepo.findActiveByVehicleId(nextVehicleId);
        if (activeVehicleUnit && activeVehicleUnit.id !== mobileUnitId) {
          throw new ConflictDomainException(
            'El vehículo ya está asignado a otro móvil activo.',
          );
        }
      }
    }

    if (command.groupId !== undefined) {
      const group = await this.mobileUnitRepo.findGroupById(command.groupId);
      if (!group || !group.isActive) {
        throw new EntityNotFoundException('Grupo de móvil', command.groupId);
      }
    }

    if (command.mobileTypeId !== undefined) {
      const mobileType = await this.mobileUnitRepo.findTypeById(
        command.mobileTypeId,
      );
      if (!mobileType || !mobileType.isActive) {
        throw new EntityNotFoundException(
          'Tipo de móvil',
          command.mobileTypeId,
        );
      }
    }

    const nextDriverIsOwner = command.driverIsOwner ?? existing.driverIsOwner;
    let nextOwnerPartnerId =
      command.ownerPartnerId !== undefined
        ? command.ownerPartnerId
        : existing.ownerPartnerId;

    if (nextDriverIsOwner) {
      nextOwnerPartnerId = null;
    } else {
      if (!nextOwnerPartnerId) {
        throw new ValidationDomainException(
          'Debes indicar ownerPartnerId cuando driverIsOwner es false.',
        );
      }
      const partner = await this.partnerRepo.findById(nextOwnerPartnerId);
      if (!partner || !partner.isActive) {
        throw new EntityNotFoundException('Socio', nextOwnerPartnerId);
      }
      if (partner.branchId !== existing.branchId) {
        throw new ValidationDomainException(
          'El socio propietario no pertenece a la sucursal del móvil.',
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

    const updated = await this.mobileUnitRepo.update(
      mobileUnitId,
      {
        mobileNumber: command.mobileNumber !== undefined ? nextMobileNumber : undefined,
        driverId: command.driverId,
        vehicleId: command.vehicleId,
        groupId: command.groupId,
        mobileTypeId: command.mobileTypeId,
        driverIsOwner: nextDriverIsOwner,
        ownerPartnerId: nextOwnerPartnerId,
        entryDate: parsedEntryDate,
        affiliateType: command.affiliateType,
        isActive: command.isActive,
      },
      existing.vehicleId,
    );

    return toMobileUnitView(updated);
  }
}
