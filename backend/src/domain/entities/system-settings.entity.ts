import { PhoneNumber } from '../value-objects/phone-number.vo';

export interface SystemBrandingView {
  appName: string;
  logoUrl: string | null;
  supportPhone: string | null;
  supportPhoneCountryCode: string | null;
  supportPhoneNumber: string | null;
  supportEmail: string | null;
}

export interface SystemMapConfigView {
  pmtilesUrl: string | null;
  glyphsUrl: string | null;
  spritesUrl: string | null;
  maxZoom: number;
}

export interface SystemSettingsProps {
  appName: string;
  logoStoragePath: string | null;
  logoUrl: string | null;
  supportPhone: string | null;
  supportPhoneCountryCode: string | null;
  supportEmail: string | null;
  mapPmtilesUrl: string | null;
  mapGlyphsUrl: string | null;
  mapSpritesUrl: string | null;
  mapMaxZoom: number;
  updatedByUserId: string | null;
  updatedAt: Date;
}

export class SystemSettings {
  readonly appName: string;
  readonly logoStoragePath: string | null;
  readonly logoUrl: string | null;
  readonly supportPhone: string | null;
  readonly supportPhoneCountryCode: string | null;
  readonly supportEmail: string | null;
  readonly mapPmtilesUrl: string | null;
  readonly mapGlyphsUrl: string | null;
  readonly mapSpritesUrl: string | null;
  readonly mapMaxZoom: number;
  readonly updatedByUserId: string | null;
  readonly updatedAt: Date;

  constructor(props: SystemSettingsProps) {
    this.appName = props.appName;
    this.logoStoragePath = props.logoStoragePath;
    this.logoUrl = props.logoUrl;
    this.supportPhone = props.supportPhone;
    this.supportPhoneCountryCode = props.supportPhoneCountryCode;
    this.supportEmail = props.supportEmail;
    this.mapPmtilesUrl = props.mapPmtilesUrl;
    this.mapGlyphsUrl = props.mapGlyphsUrl;
    this.mapSpritesUrl = props.mapSpritesUrl;
    this.mapMaxZoom = props.mapMaxZoom;
    this.updatedByUserId = props.updatedByUserId;
    this.updatedAt = props.updatedAt;
  }

  toBrandingView(): SystemBrandingView {
    let supportPhoneCountryCode: string | null = this.supportPhoneCountryCode;
    let supportPhoneNumber: string | null = null;

    if (this.supportPhone) {
      if (
        supportPhoneCountryCode &&
        this.supportPhone.startsWith(supportPhoneCountryCode)
      ) {
        supportPhoneNumber = this.supportPhone.slice(
          supportPhoneCountryCode.length,
        );
      } else {
        try {
          const parsed = PhoneNumber.parse(
            this.supportPhone,
            supportPhoneCountryCode,
          );
          supportPhoneCountryCode = parsed.countryCode;
          supportPhoneNumber = parsed.nationalNumber;
        } catch {
          supportPhoneNumber = this.supportPhone;
        }
      }
    }

    return {
      appName: this.appName,
      logoUrl: this.logoUrl,
      supportPhone: this.supportPhone,
      supportPhoneCountryCode,
      supportPhoneNumber,
      supportEmail: this.supportEmail,
    };
  }

  toMapConfigView(): SystemMapConfigView {
    return {
      pmtilesUrl: this.mapPmtilesUrl,
      glyphsUrl: this.mapGlyphsUrl,
      spritesUrl: this.mapSpritesUrl,
      maxZoom: this.mapMaxZoom,
    };
  }
}
