import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type {
  AvailableMobileNumbersView,
  AvailableNumbersParams,
  CreateMobileGroupPayload,
  CreateMobileTypePayload,
  CreateMobileUnitPayload,
  ListMobileUnitsParams,
  MobileGroupView,
  MobileTypeView,
  MobileUnitView,
  PaginatedMobileUnitsResponse,
  UpdateMobileGroupPayload,
  UpdateMobileUnitPayload,
} from '../../../types/mobile-unit.types';

export const mobileUnitsApi = {
  listGroups(): Promise<MobileGroupView[]> {
    return apiRequest<MobileGroupView[]>('/mobile-groups');
  },

  createGroup(payload: CreateMobileGroupPayload): Promise<MobileGroupView> {
    return apiRequest<MobileGroupView>('/mobile-groups', {
      method: 'POST',
      body: cleanPayload({
        code: payload.code.trim().toUpperCase(),
        name: payload.name,
      }),
    });
  },

  updateGroup(
    id: string,
    payload: UpdateMobileGroupPayload,
  ): Promise<MobileGroupView> {
    const body: Record<string, unknown> = {};
    if (payload.name !== undefined && payload.name.trim() !== '') {
      body.name = payload.name.trim();
    }
    if (payload.isActive !== undefined) {
      body.isActive = payload.isActive;
    }
    return apiRequest<MobileGroupView>(`/mobile-groups/${id}`, {
      method: 'PATCH',
      body,
    });
  },

  listTypes(): Promise<MobileTypeView[]> {
    return apiRequest<MobileTypeView[]>('/mobile-types');
  },

  createType(payload: CreateMobileTypePayload): Promise<MobileTypeView> {
    return apiRequest<MobileTypeView>('/mobile-types', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  getAvailableNumbers(
    params: AvailableNumbersParams = {},
  ): Promise<AvailableMobileNumbersView> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.from !== undefined) query.set('from', String(params.from));
    if (params.to !== undefined) query.set('to', String(params.to));

    const qs = query.toString();
    return apiRequest<AvailableMobileNumbersView>(
      `/mobile-units/available-numbers${qs ? `?${qs}` : ''}`,
    );
  },

  listMobileUnits(
    params: ListMobileUnitsParams = {},
  ): Promise<PaginatedMobileUnitsResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.groupId) query.set('groupId', params.groupId);
    if (params.mobileTypeId) query.set('mobileTypeId', params.mobileTypeId);
    if (typeof params.isActive === 'boolean') {
      query.set('isActive', String(params.isActive));
    }
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedMobileUnitsResponse>(
      `/mobile-units${qs ? `?${qs}` : ''}`,
    );
  },

  getMobileUnit(id: string): Promise<MobileUnitView> {
    return apiRequest<MobileUnitView>(`/mobile-units/${id}`);
  },

  createMobileUnit(
    payload: CreateMobileUnitPayload,
  ): Promise<MobileUnitView> {
    const body: Record<string, unknown> = {
      mobileNumber: payload.mobileNumber.trim(),
      driverId: payload.driverId,
      vehicleId: payload.vehicleId,
      groupId: payload.groupId,
      mobileTypeId: payload.mobileTypeId,
      driverIsOwner: payload.driverIsOwner,
      ownerPartnerId: payload.driverIsOwner ? null : payload.ownerPartnerId,
      ownerDriverId: payload.driverIsOwner ? null : payload.ownerDriverId,
      entryDate: payload.entryDate,
      affiliateType: payload.affiliateType,
    };
    if (payload.branchId) {
      body.branchId = payload.branchId;
    }

    return apiRequest<MobileUnitView>('/mobile-units', {
      method: 'POST',
      body,
    });
  },

  updateMobileUnit(
    id: string,
    payload: UpdateMobileUnitPayload,
  ): Promise<MobileUnitView> {
    const body: Record<string, unknown> = {};
    if (payload.mobileNumber !== undefined) {
      body.mobileNumber = payload.mobileNumber.trim();
    }
    if (payload.driverId !== undefined) body.driverId = payload.driverId;
    if (payload.vehicleId !== undefined) body.vehicleId = payload.vehicleId;
    if (payload.groupId !== undefined) body.groupId = payload.groupId;
    if (payload.mobileTypeId !== undefined) {
      body.mobileTypeId = payload.mobileTypeId;
    }
    if (payload.driverIsOwner !== undefined) {
      body.driverIsOwner = payload.driverIsOwner;
      body.ownerPartnerId = payload.driverIsOwner
        ? null
        : (payload.ownerPartnerId ?? null);
      body.ownerDriverId = payload.driverIsOwner
        ? null
        : (payload.ownerDriverId ?? null);
    } else {
      if (payload.ownerPartnerId !== undefined) {
        body.ownerPartnerId = payload.ownerPartnerId;
      }
      if (payload.ownerDriverId !== undefined) {
        body.ownerDriverId = payload.ownerDriverId;
      }
    }
    if (payload.entryDate !== undefined) body.entryDate = payload.entryDate;
    if (payload.affiliateType !== undefined) {
      body.affiliateType = payload.affiliateType;
    }
    if (payload.isActive !== undefined) body.isActive = payload.isActive;
    if (payload.isTemporaryVehicleReplacement !== undefined) {
      body.isTemporaryVehicleReplacement = payload.isTemporaryVehicleReplacement;
    }
    if (payload.reason && payload.reason.trim() !== '') {
      body.reason = payload.reason.trim();
    }

    return apiRequest<MobileUnitView>(`/mobile-units/${id}`, {
      method: 'PATCH',
      body,
    });
  },
};
