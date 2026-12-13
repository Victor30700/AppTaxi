import { GeoPoint, Zone } from '../entities/zone.entity';

export interface ListZonesFilter {
  branchId?: string;
  search?: string;
  isActive?: boolean;
}

export interface CreateZoneInput {
  branchId: string;
  name: string;
  color: string;
  isActive: boolean;
  coordinates: GeoPoint[];
  autoClip: boolean;
}

export interface UpdateZoneInput {
  name?: string;
  color?: string;
  isActive?: boolean;
  coordinates?: GeoPoint[];
  autoClip: boolean;
}

export interface ZoneMutationResult {
  zone: Zone;
  wasClipped: boolean;
  clippedAgainst: string[];
}

export interface LookupZoneByPointInput {
  lat: number;
  lng: number;
  branchId?: string;
}

export abstract class ZoneRepositoryPort {
  abstract findAll(filter: ListZonesFilter): Promise<Zone[]>;
  abstract findById(id: string): Promise<Zone | null>;
  abstract existsByBranchAndName(
    branchId: string,
    name: string,
    excludeId?: string,
  ): Promise<boolean>;
  abstract create(input: CreateZoneInput): Promise<ZoneMutationResult>;
  abstract update(
    id: string,
    input: UpdateZoneInput,
  ): Promise<ZoneMutationResult | null>;
  abstract delete(id: string): Promise<boolean>;
  abstract findContainingPoint(
    input: LookupZoneByPointInput,
  ): Promise<Zone | null>;
}
