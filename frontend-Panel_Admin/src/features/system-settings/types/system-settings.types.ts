export interface SystemBranding {
  appName: string;
  logoUrl: string | null;
  supportPhone: string | null;
  supportPhoneCountryCode: string | null;
  supportPhoneNumber: string | null;
  supportEmail: string | null;
}

export interface PublicSystemSettingsResponse {
  branding: SystemBranding;
  updatedAt: string;
}

export interface MapSystemSettingsResponse {
  pmtilesUrl: string;
  glyphsUrl: string | null;
  spritesUrl: string | null;
  maxZoom: number;
  updatedAt: string;
}

export interface UpdateBrandingPayload {
  appName?: string;
  supportPhoneCountryCode?: string | null;
  supportPhone?: string | null;
  supportEmail?: string | null;
}

export interface UploadSystemLogoResponse {
  logoUrl: string;
  branding: SystemBranding;
  updatedAt: string;
}
