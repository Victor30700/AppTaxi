import { User } from '../../../domain/entities/user.entity';
import { GeoPoint, Zone } from '../../../domain/entities/zone.entity';
import { UserRole } from '../../../domain/enums/user-role.enum';
import {
  ConflictDomainException,
  EntityNotFoundException,
  ForbiddenBranchScopeException,
  ValidationDomainException,
} from '../../../domain/exceptions/domain.exception';
import { BranchRepositoryPort } from '../../../domain/ports/branch-repository.port';
import {
  ZoneMutationResult,
  ZoneRepositoryPort,
} from '../../../domain/ports/zone-repository.port';

export interface ZoneView {
  id: string;
  branchId: string;
  name: string;
  color: string;
  isActive: boolean;
  coordinates: GeoPoint[];
  center: GeoPoint;
  areaSqm: number;
  createdAt: string;
  updatedAt: string;
}

export interface ZoneMutationView extends ZoneView {
  wasClipped: boolean;
  clippedAgainst: string[];
}

export interface ZoneLookupView {
  zone: ZoneView | null;
}

const DEFAULT_ZONE_COLOR = '#3B82F6';

export function isZonesAutoClipEnabled(): boolean {
  const raw = process.env.ZONES_AUTO_CLIP;
  if (raw === undefined || raw.trim() === '') {
    return true;
  }
  return !['false', '0', 'no', 'off'].includes(raw.trim().toLowerCase());
}

function toZoneView(zone: Zone): ZoneView {
  return {
    id: zone.id,
    branchId: zone.branchId,
    name: zone.name,
    color: zone.color,
    isActive: zone.isActive,
    coordinates: zone.coordinates,
    center: zone.center,
    areaSqm: zone.areaSqm,
    createdAt: zone.createdAt.toISOString(),
    updatedAt: zone.updatedAt.toISOString(),
  };
}

function toZoneMutationView(result: ZoneMutationResult): ZoneMutationView {
  return {
    ...toZoneView(result.zone),
    wasClipped: result.wasClipped,
    clippedAgainst: result.clippedAgainst,
  };
}

export interface ListZonesQuery {
  branchId?: string;
  search?: string;
  isActive?: boolean;
}

export class ListZonesUseCase {
  constructor(private readonly zoneRepo: ZoneRepositoryPort) {}

  async execute(actor: User, query: ListZonesQuery): Promise<ZoneView[]> {
    let scopedBranchId: string | undefined;
    if (actor.role === UserRole.ADMIN) {
      scopedBranchId = query.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      scopedBranchId = actor.branchId;
    } else {
      throw new ForbiddenBranchScopeException();
    }

    const zones = await this.zoneRepo.findAll({
      branchId: scopedBranchId,
      search: query.search?.trim() || undefined,
      isActive: query.isActive,
    });
    return zones.map(toZoneView);
  }
}

export class GetZoneByIdUseCase {
  constructor(private readonly zoneRepo: ZoneRepositoryPort) {}

  async execute(actor: User, zoneId: string): Promise<ZoneView> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const zone = await this.zoneRepo.findById(zoneId);
    if (!zone) {
      throw new EntityNotFoundException('Zona', zoneId);
    }

    if (
      actor.role === UserRole.BRANCH_ADMIN &&
      zone.branchId !== actor.branchId
    ) {
      throw new ForbiddenBranchScopeException(
        'No tienes permisos para consultar zonas de otra sucursal.',
      );
    }

    return toZoneView(zone);
  }
}

export interface CreateZoneCommand {
  branchId?: string;
  name: string;
  color?: string;
  isActive?: boolean;
  coordinates: GeoPoint[];
}

export class CreateZoneUseCase {
  constructor(
    private readonly zoneRepo: ZoneRepositoryPort,
    private readonly branchRepo: BranchRepositoryPort,
  ) {}

  async execute(
    actor: User,
    command: CreateZoneCommand,
  ): Promise<ZoneMutationView> {
    let targetBranchId: string;
    if (actor.role === UserRole.ADMIN) {
      if (!command.branchId) {
        throw new ValidationDomainException(
          'Debes indicar la sucursal (branchId) para crear una zona.',
        );
      }
      targetBranchId = command.branchId;
    } else if (actor.role === UserRole.BRANCH_ADMIN && actor.branchId) {
      if (command.branchId && command.branchId !== actor.branchId) {
        throw new ForbiddenBranchScopeException(
          'No tienes permisos para crear zonas en otra sucursal.',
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

    const cleanName = command.name.trim();
    const duplicated = await this.zoneRepo.existsByBranchAndName(
      targetBranchId,
      cleanName,
    );
    if (duplicated) {
      throw new ConflictDomainException(
        `Ya existe una zona llamada "${cleanName}" en esta sucursal.`,
      );
    }

    const result = await this.zoneRepo.create({
      branchId: targetBranchId,
      name: cleanName,
      color: (command.color ?? DEFAULT_ZONE_COLOR).trim().toUpperCase(),
      isActive: command.isActive ?? true,
      coordinates: command.coordinates,
      autoClip: isZonesAutoClipEnabled(),
    });

    return toZoneMutationView(result);
  }
}

export interface UpdateZoneCommand {
  name?: string;
  color?: string;
  isActive?: boolean;
  coordinates?: GeoPoint[];
}

export class UpdateZoneUseCase {
  constructor(private readonly zoneRepo: ZoneRepositoryPort) {}

  async execute(
    actor: User,
    zoneId: string,
    command: UpdateZoneCommand,
  ): Promise<ZoneMutationView> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const existing = await this.zoneRepo.findById(zoneId);
    if (!existing) {
      throw new EntityNotFoundException('Zona', zoneId);
    }

    if (
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId !== actor.branchId
    ) {
      throw new ForbiddenBranchScopeException(
        'No tienes permisos para editar zonas de otra sucursal.',
      );
    }

    if (command.name !== undefined) {
      const cleanName = command.name.trim();
      const duplicated = await this.zoneRepo.existsByBranchAndName(
        existing.branchId,
        cleanName,
        existing.id,
      );
      if (duplicated) {
        throw new ConflictDomainException(
          `Ya existe otra zona llamada "${cleanName}" en esta sucursal.`,
        );
      }
    }

    const result = await this.zoneRepo.update(zoneId, {
      name: command.name?.trim(),
      color: command.color?.trim().toUpperCase(),
      isActive: command.isActive,
      coordinates: command.coordinates,
      autoClip: isZonesAutoClipEnabled(),
    });

    if (!result) {
      throw new EntityNotFoundException('Zona', zoneId);
    }

    return toZoneMutationView(result);
  }
}

export class DeleteZoneUseCase {
  constructor(private readonly zoneRepo: ZoneRepositoryPort) {}

  async execute(
    actor: User,
    zoneId: string,
  ): Promise<{ deleted: true; id: string }> {
    if (
      actor.role !== UserRole.ADMIN &&
      !(actor.role === UserRole.BRANCH_ADMIN && actor.branchId)
    ) {
      throw new ForbiddenBranchScopeException();
    }

    const existing = await this.zoneRepo.findById(zoneId);
    if (!existing) {
      throw new EntityNotFoundException('Zona', zoneId);
    }

    if (
      actor.role === UserRole.BRANCH_ADMIN &&
      existing.branchId !== actor.branchId
    ) {
      throw new ForbiddenBranchScopeException(
        'No tienes permisos para eliminar zonas de otra sucursal.',
      );
    }

    await this.zoneRepo.delete(zoneId);
    return { deleted: true, id: zoneId };
  }
}

export interface LookupZoneQuery {
  lat: number;
  lng: number;
  branchId?: string;
}

export class LookupZoneByPointUseCase {
  constructor(private readonly zoneRepo: ZoneRepositoryPort) {}

  async execute(
    actor: User,
    query: LookupZoneQuery,
  ): Promise<ZoneLookupView> {
    let scopedBranchId: string | undefined;
    if (
      (actor.role === UserRole.BRANCH_ADMIN || actor.role === UserRole.DRIVER) &&
      actor.branchId
    ) {
      scopedBranchId = actor.branchId;
    } else {
      scopedBranchId = query.branchId;
    }

    const zone = await this.zoneRepo.findContainingPoint({
      lat: query.lat,
      lng: query.lng,
      branchId: scopedBranchId,
    });

    return {
      zone: zone ? toZoneView(zone) : null,
    };
  }
}
