import { SystemSettings } from '../entities/system-settings.entity';

export interface UpdateSystemBrandingInput {
  appName?: string;
  supportPhone?: string | null;
  supportPhoneCountryCode?: string | null;
  supportEmail?: string | null;
  updatedByUserId: string;
}

export interface UpdateSystemLogoInput {
  logoStoragePath: string;
  logoUrl: string;
  updatedByUserId: string;
}

export interface UpdateSystemMapInput {
  mapPmtilesUrl?: string | null;
  mapGlyphsUrl?: string | null;
  mapSpritesUrl?: string | null;
  mapMaxZoom?: number;
}

export interface GetSystemSettingsOptions {
  forceRefresh?: boolean;
}

export abstract class SystemSettingsRepositoryPort {
  abstract getSettings(
    options?: GetSystemSettingsOptions,
  ): Promise<SystemSettings>;

  abstract updateBranding(
    input: UpdateSystemBrandingInput,
  ): Promise<SystemSettings>;

  abstract updateLogo(input: UpdateSystemLogoInput): Promise<SystemSettings>;

  abstract updateMapConfig(input: UpdateSystemMapInput): Promise<SystemSettings>;

  abstract invalidateCache(): void;
}
