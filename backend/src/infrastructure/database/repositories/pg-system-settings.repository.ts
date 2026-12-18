import { Inject, Injectable } from '@nestjs/common';
import { SystemSettings } from '../../../domain/entities/system-settings.entity';
import {
  GetSystemSettingsOptions,
  SystemSettingsRepositoryPort,
  UpdateSystemBrandingInput,
  UpdateSystemLogoInput,
  UpdateSystemMapInput,
} from '../../../domain/ports/system-settings-repository.port';
import { DatabaseService } from '../database.service';

interface SystemSettingsRow {
  app_name: string;
  logo_storage_path: string | null;
  logo_url: string | null;
  support_phone: string | null;
  support_phone_country_code: string | null;
  support_email: string | null;
  map_pmtiles_url: string | null;
  map_glyphs_url: string | null;
  map_sprites_url: string | null;
  map_max_zoom: number;
  updated_by_user_id: string | null;
  updated_at: Date;
}

const SELECT_COLUMNS = `
  app_name,
  logo_storage_path,
  logo_url,
  support_phone,
  support_phone_country_code,
  support_email,
  map_pmtiles_url,
  map_glyphs_url,
  map_sprites_url,
  map_max_zoom,
  updated_by_user_id,
  updated_at
`;

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutos fijos (expira sí o sí al cumplirse 10 min)
const REFRESH_COOLDOWN_MS = 30 * 1000; // Cooldown anti-abuso para ?refresh=true

@Injectable()
export class PgSystemSettingsRepository extends SystemSettingsRepositoryPort {
  private cached: {
    value: SystemSettings;
    fetchedAt: number;
    expiresAt: number;
  } | null = null;

  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private mapRow(row: SystemSettingsRow): SystemSettings {
    return new SystemSettings({
      appName: row.app_name,
      logoStoragePath: row.logo_storage_path,
      logoUrl: row.logo_url,
      supportPhone: row.support_phone,
      supportPhoneCountryCode: row.support_phone_country_code,
      supportEmail: row.support_email,
      mapPmtilesUrl: row.map_pmtiles_url,
      mapGlyphsUrl: row.map_glyphs_url,
      mapSpritesUrl: row.map_sprites_url,
      mapMaxZoom: Number(row.map_max_zoom),
      updatedByUserId: row.updated_by_user_id,
      updatedAt: new Date(row.updated_at),
    });
  }

  private setCache(settings: SystemSettings): SystemSettings {
    const now = Date.now();
    this.cached = {
      value: settings,
      fetchedAt: now,
      expiresAt: now + CACHE_TTL_MS,
    };
    return settings;
  }

  invalidateCache(): void {
    this.cached = null;
  }

  private async ensureSingletonRow(): Promise<SystemSettings> {
    const t = this.db.table('system_settings');
    const result = await this.db.query<SystemSettingsRow>(
      `SELECT ${SELECT_COLUMNS} FROM ${t} WHERE id = 1`,
    );

    if (result.rows[0]) {
      return this.mapRow(result.rows[0]);
    }

    const defaultAppName = process.env.COMPANY_NAME?.trim() || 'AppTaxi';
    const inserted = await this.db.query<SystemSettingsRow>(
      `
        INSERT INTO ${t} (id, app_name, map_max_zoom)
        VALUES (1, $1, 15)
        ON CONFLICT (id) DO UPDATE SET app_name = ${t}.app_name
        RETURNING ${SELECT_COLUMNS}
      `,
      [defaultAppName],
    );
    return this.mapRow(inserted.rows[0]);
  }

  async getSettings(
    options?: GetSystemSettingsOptions,
  ): Promise<SystemSettings> {
    const now = Date.now();

    if (options?.forceRefresh) {
      if (
        this.cached &&
        now - this.cached.fetchedAt < REFRESH_COOLDOWN_MS
      ) {
        return this.cached.value;
      }
      const settings = await this.ensureSingletonRow();
      return this.setCache(settings);
    }

    if (this.cached && now < this.cached.expiresAt) {
      return this.cached.value;
    }

    const settings = await this.ensureSingletonRow();
    return this.setCache(settings);
  }

  async updateBranding(
    input: UpdateSystemBrandingInput,
  ): Promise<SystemSettings> {
    await this.ensureSingletonRow();

    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.appName !== undefined) {
      params.push(input.appName);
      sets.push(`app_name = $${params.length}`);
    }
    if (input.supportPhone !== undefined) {
      params.push(input.supportPhone);
      sets.push(`support_phone = $${params.length}`);
    }
    if (input.supportPhoneCountryCode !== undefined) {
      params.push(input.supportPhoneCountryCode);
      sets.push(`support_phone_country_code = $${params.length}`);
    }
    if (input.supportEmail !== undefined) {
      params.push(input.supportEmail);
      sets.push(`support_email = $${params.length}`);
    }

    params.push(input.updatedByUserId);
    sets.push(`updated_by_user_id = $${params.length}`);
    sets.push(`updated_at = NOW()`);

    const t = this.db.table('system_settings');
    const result = await this.db.query<SystemSettingsRow>(
      `
        UPDATE ${t}
        SET ${sets.join(', ')}
        WHERE id = 1
        RETURNING ${SELECT_COLUMNS}
      `,
      params,
    );

    return this.setCache(this.mapRow(result.rows[0]));
  }

  async updateLogo(input: UpdateSystemLogoInput): Promise<SystemSettings> {
    await this.ensureSingletonRow();

    const t = this.db.table('system_settings');
    const result = await this.db.query<SystemSettingsRow>(
      `
        UPDATE ${t}
        SET
          logo_storage_path = $1,
          logo_url = $2,
          updated_by_user_id = $3,
          updated_at = NOW()
        WHERE id = 1
        RETURNING ${SELECT_COLUMNS}
      `,
      [input.logoStoragePath, input.logoUrl, input.updatedByUserId],
    );

    return this.setCache(this.mapRow(result.rows[0]));
  }

  async updateMapConfig(input: UpdateSystemMapInput): Promise<SystemSettings> {
    await this.ensureSingletonRow();

    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.mapPmtilesUrl !== undefined) {
      params.push(input.mapPmtilesUrl);
      sets.push(`map_pmtiles_url = $${params.length}`);
    }
    if (input.mapGlyphsUrl !== undefined) {
      params.push(input.mapGlyphsUrl);
      sets.push(`map_glyphs_url = $${params.length}`);
    }
    if (input.mapSpritesUrl !== undefined) {
      params.push(input.mapSpritesUrl);
      sets.push(`map_sprites_url = $${params.length}`);
    }
    if (input.mapMaxZoom !== undefined) {
      params.push(input.mapMaxZoom);
      sets.push(`map_max_zoom = $${params.length}`);
    }

    sets.push(`updated_at = NOW()`);

    const t = this.db.table('system_settings');
    const result = await this.db.query<SystemSettingsRow>(
      `
        UPDATE ${t}
        SET ${sets.join(', ')}
        WHERE id = 1
        RETURNING ${SELECT_COLUMNS}
      `,
      params,
    );

    return this.setCache(this.mapRow(result.rows[0]));
  }
}
