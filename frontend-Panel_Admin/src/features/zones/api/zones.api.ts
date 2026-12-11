import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type {
  CreateZonePayload,
  DeleteZoneResponse,
  ListZonesParams,
  UpdateZonePayload,
  ZoneLookupResponse,
  ZoneMutationResponse,
  ZoneView,
} from '../types/zone.types';

export const zonesApi = {
  listZones(params: ListZonesParams = {}): Promise<ZoneView[]> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (typeof params.isActive === 'boolean') {
      query.set('isActive', String(params.isActive));
    }
    const qs = query.toString();
    return apiRequest<ZoneView[]>(`/zones${qs ? `?${qs}` : ''}`);
  },

  getZone(id: string): Promise<ZoneView> {
    return apiRequest<ZoneView>(`/zones/${id}`);
  },

  createZone(payload: CreateZonePayload): Promise<ZoneMutationResponse> {
    return apiRequest<ZoneMutationResponse>('/zones', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  updateZone(
    id: string,
    payload: UpdateZonePayload,
  ): Promise<ZoneMutationResponse> {
    return apiRequest<ZoneMutationResponse>(`/zones/${id}`, {
      method: 'PATCH',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  deleteZone(id: string): Promise<DeleteZoneResponse> {
    return apiRequest<DeleteZoneResponse>(`/zones/${id}`, {
      method: 'DELETE',
    });
  },

  lookupZone(params: {
    lat: number;
    lng: number;
    branchId?: string;
  }): Promise<ZoneLookupResponse> {
    const query = new URLSearchParams({
      lat: String(params.lat),
      lng: String(params.lng),
    });
    if (params.branchId) query.set('branchId', params.branchId);
    return apiRequest<ZoneLookupResponse>(`/zones/lookup?${query.toString()}`);
  },
};
