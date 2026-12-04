import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type {
  CreatePartnerPayload,
  ListPartnersParams,
  PaginatedPartnersResponse,
  PartnerView,
  UpdatePartnerPayload,
} from '../../../types/partner.types';

export const partnersApi = {
  listPartners(
    params: ListPartnersParams = {},
  ): Promise<PaginatedPartnersResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.affiliateType) query.set('affiliateType', params.affiliateType);
    if (typeof params.isActive === 'boolean') {
      query.set('isActive', String(params.isActive));
    }
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedPartnersResponse>(
      `/partners${qs ? `?${qs}` : ''}`,
    );
  },

  getPartner(id: string): Promise<PartnerView> {
    return apiRequest<PartnerView>(`/partners/${id}`);
  },

  createPartner(payload: CreatePartnerPayload): Promise<PartnerView> {
    return apiRequest<PartnerView>('/partners', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  updatePartner(
    id: string,
    payload: UpdatePartnerPayload,
  ): Promise<PartnerView> {
    return apiRequest<PartnerView>(`/partners/${id}`, {
      method: 'PATCH',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },
};
