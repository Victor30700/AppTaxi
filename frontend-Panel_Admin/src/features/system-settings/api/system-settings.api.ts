import { apiRequest } from '../../../lib/api-client';
import type {
  MapSystemSettingsResponse,
  PublicSystemSettingsResponse,
  UpdateBrandingPayload,
  UploadSystemLogoResponse,
} from '../types/system-settings.types';

export const systemSettingsApi = {
  getPublicBranding(): Promise<PublicSystemSettingsResponse> {
    return apiRequest<PublicSystemSettingsResponse>('/system-settings', {
      skipAuth: true,
      skipAuthRefresh: true,
    });
  },

  getMapConfig(options?: {
    refresh?: boolean;
  }): Promise<MapSystemSettingsResponse> {
    const path = options?.refresh
      ? '/system-settings/map?refresh=true'
      : '/system-settings/map';
    return apiRequest<MapSystemSettingsResponse>(path);
  },

  updateBranding(
    payload: UpdateBrandingPayload,
  ): Promise<PublicSystemSettingsResponse> {
    const body: Record<string, string | null> = {};
    if (payload.appName !== undefined) {
      body.appName = payload.appName.trim();
    }
    if (payload.supportPhoneCountryCode !== undefined) {
      body.supportPhoneCountryCode = payload.supportPhoneCountryCode;
    }
    if (payload.supportPhone !== undefined) {
      body.supportPhone =
        payload.supportPhone === null ? null : payload.supportPhone.trim();
    }
    if (payload.supportEmail !== undefined) {
      body.supportEmail =
        payload.supportEmail === null ? null : payload.supportEmail.trim();
    }

    return apiRequest<PublicSystemSettingsResponse>('/system-settings', {
      method: 'PATCH',
      body,
    });
  },

  uploadLogo(file: File): Promise<UploadSystemLogoResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<UploadSystemLogoResponse>('/uploads/system-logo', {
      method: 'POST',
      body: formData,
    });
  },
};
