export interface ZoneCoordinate {
  lat: number;
  lng: number;
}

export interface ZoneView {
  id: string;
  branchId: string;
  name: string;
  color: string;
  isActive: boolean;
  coordinates: ZoneCoordinate[];
  center: ZoneCoordinate;
  areaSqm: number;
  createdAt: string;
  updatedAt: string;
}

export interface ZoneMutationResponse extends ZoneView {
  wasClipped: boolean;
  clippedAgainst: string[];
}

export interface ListZonesParams {
  branchId?: string;
  search?: string;
  isActive?: boolean;
}

export interface CreateZonePayload {
  branchId: string;
  name: string;
  color: string;
  isActive?: boolean;
  coordinates: ZoneCoordinate[];
}

export interface UpdateZonePayload {
  name?: string;
  color?: string;
  isActive?: boolean;
  coordinates?: ZoneCoordinate[];
}

export interface DeleteZoneResponse {
  deleted: boolean;
  id: string;
}

export interface ZoneLookupResponse {
  zone: ZoneView | null;
}
