import { User } from '../../../domain/entities/user.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import {
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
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
import {
  CreateDriverKardexEntryInput,
  CreateVehicleKardexEntryInput,
} from '../../../domain/ports/kardex-repository.port';
import {
  MobileUnitCursor,
  MobileUnitRepositoryPort,
} from '../../../domain/ports/mobile-unit-repository.port';
import { PartnerRepositoryPort } from '../../../domain/ports/partner-repository.port';
import { VehicleRepositoryPort } from '../../../domain/ports/vehicle-repository.port';
import {
  formatMobileRangeLabel,
  MobileUnitView,
  PaginatedMobileUnitsView,
  toMobileUnitListItemView,
  toMobileUnitView,
} from './mobile-unit-views';

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function encodeMobileUnitCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeMobileUnitCursor(rawCursor: string): MobileUnitCursor {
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

function normalizeMobileNumber(raw: string): string {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned || cleaned.length > 20) {
    throw new ValidationDomainException(
      'El número de móvil es obligatorio (máximo 20 caracteres).',
    );
  }
  return cleaned;
}

function validateMobileNumberInGroupRange(
  mobileNumber: string,
  group: { name: string; rangeStart: number | null; rangeEnd: number | null },
): void {
  if (group.rangeStart === null || group.rangeEnd === null) {
    return;
  }
  if (!/^\d+$/.test(mobileNumber)) {
    const label = formatMobileRangeLabel(group.rangeStart, group.rangeEnd);
    throw new ValidationDomainException(
      `El grupo ${group.name} (${label}) requiere un número de móvil numérico dentro de su rango.`,
    );
  }
  const numeric = Number(mobileNumber);
  if (numeric < group.rangeStart || numeric > group.rangeEnd) {
    const label = formatMobileRangeLabel(group.rangeStart, group.rangeEnd);
    throw new ValidationDomainException(
      `El número de móvil "${mobileNumber}" está fuera del rango permitido para ${group.name} (${label}).`,
    );
  }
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
  ownerDriverId?: string | null;
  entryDate: string;
  affiliateType: PartnerAffiliateType;
  reason?: string;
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
    validateMobileNumberInGroupRange(mobileNumber, group);

    const mobileType = await this.mobileUnitRepo.findTypeById(
      command.mobileTypeId,
    );
    if (!mobileType || !mobileType.isActive) {
      throw new EntityNotFoundException('Tipo de móvil', command.mobileTypeId);
    }

    let resolvedDriverIsOwner = command.driverIsOwner;
    let ownerPartnerId: string | null = null;
    let ownerDriverId: string | null = null;

    if (!command.driverIsOwner) {
      const hasPartner = Boolean(command.ownerPartnerId);
      const hasOwnerDriver = Boolean(command.ownerDriverId);

      if (hasPartner && hasOwnerDriver) {
        throw new ValidationDomainException(
          'Envía únicamente ownerPartnerId (socio externo) o ownerDriverId (conductor propietario), no ambos a la vez.',
        );
      }
      if (!hasPartner && !hasOwnerDriver) {
        throw new ValidationDomainException(
          'Cuando driverIsOwner es false debes enviar ownerPartnerId (socio externo) o ownerDriverId (conductor propietario).',
        );
      }

      if (command.ownerPartnerId) {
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
      } else if (command.ownerDriverId) {
        if (command.ownerDriverId === driver.user.id) {
          resolvedDriverIsOwner = true;
        } else {
          const ownerDriver = await this.driverRepo.findByUserId(
            command.ownerDriverId,
          );
          if (!ownerDriver) {
            throw new EntityNotFoundException(
              'Conductor propietario',
              command.ownerDriverId,
            );
          }
          if (!ownerDriver.user.isActive()) {
            throw new ValidationDomainException(
              'El conductor propietario seleccionado no se encuentra activo.',
            );
          }
          if (ownerDriver.profile.branchId !== targetBranchId) {
            throw new ValidationDomainException(
              'El conductor propietario seleccionado no pertenece a esta sucursal.',
            );
          }
          ownerDriverId = ownerDriver.user.id;
        }
      }
    }

    const entryDate = new Date(command.entryDate);
    if (Number.isNaN(entryDate.getTime())) {
      throw new ValidationDomainException('Fecha de ingreso inválida.');
    }

    const customReason = command.reason?.trim() || null;
    const created = await this.mobileUnitRepo.create({
      branchId: targetBranchId,
      mobileNumber,
      driverId: driver.user.id,
      vehicleId: vehicle.id,
      primaryVehicleId: vehicle.id,
      groupId: group.id,
      mobileTypeId: mobileType.id,
      driverIsOwner: resolvedDriverIsOwner,
      ownerPartnerId,
      ownerDriverId,
      entryDate,
      affiliateType: command.affiliateType,
      vehicleKardexEntries: [
        {
          branchId: targetBranchId,
          mobileNumber,
          previousMobileNumber: null,
          movementType: VehicleKardexType.ENTRY,
          primaryVehicleId: vehicle.id,
          outgoingVehicleId: null,
          incomingVehicleId: vehicle.id,
          reason:
            customReason ?? `Asignación de vehículo al móvil #${mobileNumber}`,
          recordedByUserId: actor.id,
        },
      ],
      driverKardexEntries: [
        {
          branchId: targetBranchId,
          mobileNumber,
          previousMobileNumber: null,
          movementType: DriverKardexType.ENTRY,
          incomingDriverId: driver.user.id,
          outgoingDriverId: null,
          reason:
            customReason ?? `Asignación de conductor al móvil #${mobileNumber}`,
          recordedByUserId: actor.id,
        },
      ],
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
  cursor?: string;
  limit?: number;
}

export class ListMobileUnitsUseCase {
  constructor(private readonly mobileUnitRepo: MobileUnitRepositoryPort) {}

  async execute(
    actor: User,
    query: ListMobileUnitsQuery,
  ): Promise<PaginatedMobileUnitsView> {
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
      ? decodeMobileUnitCursor(query.cursor)
      : undefined;

    const rows = await this.mobileUnitRepo.findAll({
      branchId: scopedBranchId,
      groupId: query.groupId,
      mobileTypeId: query.mobileTypeId,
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
        ? encodeMobileUnitCursor(lastRow.createdAt, lastRow.id)
        : null;

    return {
      data: pageRows.map(toMobileUnitListItemView),
      pagination: {
        limit,
        nextCursor,
        hasMore,
      },
    };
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
  ownerDriverId?: string | null;
  entryDate?: string;
  affiliateType?: PartnerAffiliateType;
  isActive?: boolean;
  isTemporaryVehicleReplacement?: boolean;
  reason?: string;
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

    const nextGroupId = command.groupId ?? existing.groupId;
    if (
      command.groupId !== undefined ||
      command.mobileNumber !== undefined ||
      (nextIsActive && !existing.isActive)
    ) {
      const group = await this.mobileUnitRepo.findGroupById(nextGroupId);
      if (!group || !group.isActive) {
        throw new EntityNotFoundException('Grupo de móvil', nextGroupId);
      }
      if (nextIsActive) {
        validateMobileNumberInGroupRange(nextMobileNumber, group);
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

    if (command.ownerPartnerId && command.ownerDriverId) {
      throw new ValidationDomainException(
        'Envía únicamente ownerPartnerId (socio externo) o ownerDriverId (conductor propietario), no ambos a la vez.',
      );
    }

    let nextDriverIsOwner = command.driverIsOwner ?? existing.driverIsOwner;
    let nextOwnerPartnerId = existing.ownerPartnerId;
    let nextOwnerDriverId = existing.ownerDriverId;

    if (command.ownerPartnerId !== undefined) {
      nextOwnerPartnerId = command.ownerPartnerId;
      if (command.ownerPartnerId) {
        nextOwnerDriverId = null;
      }
    }
    if (command.ownerDriverId !== undefined) {
      nextOwnerDriverId = command.ownerDriverId;
      if (command.ownerDriverId) {
        nextOwnerPartnerId = null;
      }
    }

    if (nextDriverIsOwner) {
      nextOwnerPartnerId = null;
      nextOwnerDriverId = null;
    } else {
      if (!nextOwnerPartnerId && !nextOwnerDriverId) {
        throw new ValidationDomainException(
          'Cuando driverIsOwner es false debes enviar ownerPartnerId (socio externo) o ownerDriverId (conductor propietario).',
        );
      }
      if (nextOwnerPartnerId) {
        const partner = await this.partnerRepo.findById(nextOwnerPartnerId);
        if (!partner || !partner.isActive) {
          throw new EntityNotFoundException('Socio', nextOwnerPartnerId);
        }
        if (partner.branchId !== existing.branchId) {
          throw new ValidationDomainException(
            'El socio propietario no pertenece a la sucursal del móvil.',
          );
        }
      } else if (nextOwnerDriverId) {
        if (nextOwnerDriverId === nextDriverId) {
          nextDriverIsOwner = true;
          nextOwnerDriverId = null;
          nextOwnerPartnerId = null;
        } else {
          const ownerDriver =
            await this.driverRepo.findByUserId(nextOwnerDriverId);
          if (!ownerDriver) {
            throw new EntityNotFoundException(
              'Conductor propietario',
              nextOwnerDriverId,
            );
          }
          if (!ownerDriver.user.isActive()) {
            throw new ValidationDomainException(
              'El conductor propietario seleccionado no se encuentra activo.',
            );
          }
          if (ownerDriver.profile.branchId !== existing.branchId) {
            throw new ValidationDomainException(
              'El conductor propietario no pertenece a la sucursal del móvil.',
            );
          }
        }
      }
    }

    let parsedEntryDate: Date | undefined;
    if (command.entryDate !== undefined) {
      parsedEntryDate = new Date(command.entryDate);
      if (Number.isNaN(parsedEntryDate.getTime())) {
        throw new ValidationDomainException('Fecha de ingreso inválida.');
      }
    }

    const customReason = command.reason?.trim() || null;
    const vehicleKardexEntries: CreateVehicleKardexEntryInput[] = [];
    const driverKardexEntries: CreateDriverKardexEntryInput[] = [];
    let nextPrimaryVehicleId = existing.primaryVehicleId;

    const isDeactivating = existing.isActive && !nextIsActive;
    const isReactivating = !existing.isActive && nextIsActive;
    const vehicleChanged = nextVehicleId !== existing.vehicleId;
    const driverChanged = nextDriverId !== existing.driverId;
    const mobileNumberChanged = nextMobileNumber !== existing.mobileNumber;

    if (isDeactivating) {
      vehicleKardexEntries.push({
        branchId: existing.branchId,
        mobileNumber: nextMobileNumber,
        previousMobileNumber: mobileNumberChanged
          ? existing.mobileNumber
          : null,
        movementType: VehicleKardexType.EXIT,
        primaryVehicleId: existing.primaryVehicleId,
        outgoingVehicleId: existing.vehicleId,
        incomingVehicleId: null,
        reason:
          customReason ?? `Baja de vehículo del móvil #${nextMobileNumber}`,
        recordedByUserId: actor.id,
      });
      driverKardexEntries.push({
        branchId: existing.branchId,
        mobileNumber: nextMobileNumber,
        previousMobileNumber: mobileNumberChanged
          ? existing.mobileNumber
          : null,
        movementType: DriverKardexType.EXIT,
        incomingDriverId: null,
        outgoingDriverId: existing.driverId,
        reason:
          customReason ?? `Retiro de conductor del móvil #${nextMobileNumber}`,
        recordedByUserId: actor.id,
      });
    } else if (isReactivating) {
      if (vehicleChanged && !command.isTemporaryVehicleReplacement) {
        nextPrimaryVehicleId = nextVehicleId;
      }
      vehicleKardexEntries.push({
        branchId: existing.branchId,
        mobileNumber: nextMobileNumber,
        previousMobileNumber: mobileNumberChanged
          ? existing.mobileNumber
          : null,
        movementType: VehicleKardexType.ENTRY,
        primaryVehicleId: nextPrimaryVehicleId,
        outgoingVehicleId: null,
        incomingVehicleId: nextVehicleId,
        reason:
          customReason ??
          `Reactivación y asignación de vehículo al móvil #${nextMobileNumber}`,
        recordedByUserId: actor.id,
      });
      driverKardexEntries.push({
        branchId: existing.branchId,
        mobileNumber: nextMobileNumber,
        previousMobileNumber: mobileNumberChanged
          ? existing.mobileNumber
          : null,
        movementType: DriverKardexType.ENTRY,
        incomingDriverId: nextDriverId,
        outgoingDriverId: null,
        reason:
          customReason ??
          `Reactivación y asignación de conductor al móvil #${nextMobileNumber}`,
        recordedByUserId: actor.id,
      });
    } else if (nextIsActive) {
      if (vehicleChanged) {
        if (nextVehicleId === existing.primaryVehicleId) {
          nextPrimaryVehicleId = existing.primaryVehicleId;
          vehicleKardexEntries.push({
            branchId: existing.branchId,
            mobileNumber: nextMobileNumber,
            previousMobileNumber: null,
            movementType: VehicleKardexType.RETURN_TO_PRIMARY,
            primaryVehicleId: nextPrimaryVehicleId,
            outgoingVehicleId: existing.vehicleId,
            incomingVehicleId: nextVehicleId,
            reason:
              customReason ??
              `Retorno a vehículo principal en móvil #${nextMobileNumber}`,
            recordedByUserId: actor.id,
          });
        } else if (command.isTemporaryVehicleReplacement) {
          nextPrimaryVehicleId = existing.primaryVehicleId;
          vehicleKardexEntries.push({
            branchId: existing.branchId,
            mobileNumber: nextMobileNumber,
            previousMobileNumber: null,
            movementType: VehicleKardexType.TEMP_REPLACEMENT,
            primaryVehicleId: nextPrimaryVehicleId,
            outgoingVehicleId: existing.vehicleId,
            incomingVehicleId: nextVehicleId,
            reason:
              customReason ??
              `Reemplazo temporal de vehículo en móvil #${nextMobileNumber}`,
            recordedByUserId: actor.id,
          });
        } else {
          nextPrimaryVehicleId = nextVehicleId;
          vehicleKardexEntries.push({
            branchId: existing.branchId,
            mobileNumber: nextMobileNumber,
            previousMobileNumber: null,
            movementType: VehicleKardexType.SWAP,
            primaryVehicleId: nextPrimaryVehicleId,
            outgoingVehicleId: existing.vehicleId,
            incomingVehicleId: nextVehicleId,
            reason:
              customReason ??
              `Cambio definitivo de vehículo en móvil #${nextMobileNumber}`,
            recordedByUserId: actor.id,
          });
        }
      }

      if (driverChanged) {
        driverKardexEntries.push({
          branchId: existing.branchId,
          mobileNumber: nextMobileNumber,
          previousMobileNumber: null,
          movementType: DriverKardexType.SWAP,
          incomingDriverId: nextDriverId,
          outgoingDriverId: existing.driverId,
          reason:
            customReason ?? `Cambio de conductor en móvil #${nextMobileNumber}`,
          recordedByUserId: actor.id,
        });
      }

      if (mobileNumberChanged) {
        vehicleKardexEntries.push({
          branchId: existing.branchId,
          mobileNumber: nextMobileNumber,
          previousMobileNumber: existing.mobileNumber,
          movementType: VehicleKardexType.MOBILE_NUMBER_CHANGE,
          primaryVehicleId: nextPrimaryVehicleId,
          outgoingVehicleId: null,
          incomingVehicleId: nextVehicleId,
          reason:
            customReason ??
            `Cambio de número de móvil de #${existing.mobileNumber} a #${nextMobileNumber}`,
          recordedByUserId: actor.id,
        });
        driverKardexEntries.push({
          branchId: existing.branchId,
          mobileNumber: nextMobileNumber,
          previousMobileNumber: existing.mobileNumber,
          movementType: DriverKardexType.MOBILE_NUMBER_CHANGE,
          incomingDriverId: nextDriverId,
          outgoingDriverId: null,
          reason:
            customReason ??
            `Cambio de número de móvil de #${existing.mobileNumber} a #${nextMobileNumber}`,
          recordedByUserId: actor.id,
        });
      }
    }

    const updated = await this.mobileUnitRepo.update(
      mobileUnitId,
      {
        mobileNumber:
          command.mobileNumber !== undefined ? nextMobileNumber : undefined,
        driverId: command.driverId,
        vehicleId: command.vehicleId,
        primaryVehicleId:
          nextPrimaryVehicleId !== existing.primaryVehicleId
            ? nextPrimaryVehicleId
            : undefined,
        groupId: command.groupId,
        mobileTypeId: command.mobileTypeId,
        driverIsOwner: nextDriverIsOwner,
        ownerPartnerId: nextOwnerPartnerId,
        ownerDriverId: nextOwnerDriverId,
        entryDate: parsedEntryDate,
        affiliateType: command.affiliateType,
        isActive: command.isActive,
        vehicleKardexEntries,
        driverKardexEntries,
      },
      existing.vehicleId,
    );

    return toMobileUnitView(updated);
  }
}
