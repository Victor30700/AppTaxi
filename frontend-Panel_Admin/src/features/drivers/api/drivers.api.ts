import { apiRequest, cleanPayload } from '../../../lib/api-client';
import type { UploadAvatarResponse } from '../../../types/auth.types';
import type {
  CreateDriverPayload,
  DriverCiSide,
  DriverView,
  ListDriversParams,
  PaginatedDriversResponse,
  UpdateDriverPayload,
  UploadDriverCiResponse,
  VerifyDriverPayload,
} from '../../../types/driver.types';

export const driversApi = {
  listDrivers(
    params: ListDriversParams = {},
  ): Promise<PaginatedDriversResponse> {
    const query = new URLSearchParams();
    if (params.branchId) query.set('branchId', params.branchId);
    if (params.verificationStatus) {
      query.set('verificationStatus', params.verificationStatus);
    }
    if (params.onlyAvailable) query.set('onlyAvailable', 'true');
    if (params.search && params.search.trim()) {
      query.set('search', params.search.trim());
    }
    if (params.cursor) query.set('cursor', params.cursor);
    if (params.limit) query.set('limit', String(params.limit));

    const qs = query.toString();
    return apiRequest<PaginatedDriversResponse>(
      `/drivers${qs ? `?${qs}` : ''}`,
    );
  },

  getDriver(id: string): Promise<DriverView> {
    return apiRequest<DriverView>(`/drivers/${id}`);
  },

  createDriver(payload: CreateDriverPayload): Promise<DriverView> {
    return apiRequest<DriverView>('/drivers', {
      method: 'POST',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  updateDriver(id: string, payload: UpdateDriverPayload): Promise<DriverView> {
    return apiRequest<DriverView>(`/drivers/${id}`, {
      method: 'PATCH',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  verifyDriver(id: string, payload: VerifyDriverPayload): Promise<DriverView> {
    return apiRequest<DriverView>(`/drivers/${id}/verify`, {
      method: 'PATCH',
      body: cleanPayload(payload as unknown as Record<string, unknown>),
    });
  },

  uploadDriverAvatar(
    driverId: string,
    file: File,
  ): Promise<UploadAvatarResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadAvatarResponse>(
      `/uploads/profile-avatar?targetUserId=${encodeURIComponent(driverId)}`,
      {
        method: 'POST',
        body: formData,
      },
    );
  },

  uploadDriverCi(
    driverId: string,
    side: DriverCiSide,
    file: File,
  ): Promise<UploadDriverCiResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadDriverCiResponse>(
      `/uploads/driver-ci/${driverId}/${side}`,
      {
        method: 'POST',
        body: formData,
      },
    );
  },
};
