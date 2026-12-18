import path from 'node:path';
import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const SCHEMA_NAME_REGEX = /^[a-z_][a-z0-9_]*$/;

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
  updated_at: Date;
}

function printUsage(): void {
  console.log(`
CLI Interna — Configuración del Sistema (AppTaxi)

Uso:
  npm --workspace=@taxiapp/backend run cli:system -- show
  npm --workspace=@taxiapp/backend run cli:system -- set-map [opciones]

Opciones para set-map:
  --pmtiles=<url>     URL del archivo .pmtiles en R2 (ej. https://maps.avigenixapp.com/bolivia_region.pmtiles)
  --clear-pmtiles     Establece map_pmtiles_url en NULL
  --glyphs=<url>      URL template de glyphs (ej. https://maps.avigenixapp.com/fonts/{fontstack}/{range}.pbf)
  --clear-glyphs      Establece map_glyphs_url en NULL
  --sprites=<url>     URL base de sprites (ej. https://maps.avigenixapp.com/sprites/v4/light)
  --clear-sprites     Establece map_sprites_url en NULL
  --max-zoom=<1..22>  Nivel de zoom máximo del archivo PMTiles (ej. 15)
`);
}

function assertValidHttpUrl(label: string, raw: string): string {
  const trimmed = raw.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`El valor de ${label} no es una URL válida: "${raw}"`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`El valor de ${label} debe usar protocolo http:// o https://.`);
  }
  return trimmed;
}

function parseSetMapArgs(args: string[]): {
  mapPmtilesUrl?: string | null;
  mapGlyphsUrl?: string | null;
  mapSpritesUrl?: string | null;
  mapMaxZoom?: number;
} {
  const result: {
    mapPmtilesUrl?: string | null;
    mapGlyphsUrl?: string | null;
    mapSpritesUrl?: string | null;
    mapMaxZoom?: number;
  } = {};

  for (const arg of args) {
    if (arg === '--clear-pmtiles') {
      result.mapPmtilesUrl = null;
    } else if (arg === '--clear-glyphs') {
      result.mapGlyphsUrl = null;
    } else if (arg === '--clear-sprites') {
      result.mapSpritesUrl = null;
    } else if (arg.startsWith('--pmtiles=')) {
      result.mapPmtilesUrl = assertValidHttpUrl(
        '--pmtiles',
        arg.slice('--pmtiles='.length),
      );
    } else if (arg.startsWith('--glyphs=')) {
      result.mapGlyphsUrl = assertValidHttpUrl(
        '--glyphs',
        arg.slice('--glyphs='.length),
      );
    } else if (arg.startsWith('--sprites=')) {
      result.mapSpritesUrl = assertValidHttpUrl(
        '--sprites',
        arg.slice('--sprites='.length),
      );
    } else if (arg.startsWith('--max-zoom=')) {
      const parsed = Number(arg.slice('--max-zoom='.length));
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 22) {
        throw new Error('--max-zoom debe ser un número entero entre 1 y 22.');
      }
      result.mapMaxZoom = parsed;
    } else {
      throw new Error(`Opción desconocida: "${arg}"`);
    }
  }

  if (
    result.mapPmtilesUrl === undefined &&
    result.mapGlyphsUrl === undefined &&
    result.mapSpritesUrl === undefined &&
    result.mapMaxZoom === undefined
  ) {
    throw new Error(
      'Debes indicar al menos una opción (--pmtiles, --glyphs, --sprites, --max-zoom o --clear-*).',
    );
  }

  return result;
}

function printRow(row: SystemSettingsRow): void {
  console.log('\nConfiguración vigente en taxiapp.system_settings:');
  console.log(
    JSON.stringify(
      {
        branding: {
          appName: row.app_name,
          logoUrl: row.logo_url,
          logoStoragePath: row.logo_storage_path,
          supportPhone: row.support_phone,
          supportPhoneCountryCode: row.support_phone_country_code,
          supportEmail: row.support_email,
        },
        map: {
          pmtilesUrl: row.map_pmtiles_url,
          glyphsUrl: row.map_glyphs_url,
          spritesUrl: row.map_sprites_url,
          maxZoom: Number(row.map_max_zoom),
        },
        updatedAt: new Date(row.updated_at).toISOString(),
      },
      null,
      2,
    ),
  );
}

async function main(): Promise<void> {
  const [, , command, ...rest] = process.argv;

  if (!command || command === '--help' || command === '-h') {
    printUsage();
    return;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('Falta DATABASE_URL en backend/.env');
  }

  const schema = (process.env.DB_SCHEMA ?? 'taxiapp').trim();
  if (!SCHEMA_NAME_REGEX.test(schema)) {
    throw new Error(`DB_SCHEMA inválido: "${schema}"`);
  }

  const table = `"${schema}"."system_settings"`;
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: { rejectUnauthorized: false },
  });

  try {
    if (command === 'show') {
      const res = await pool.query<SystemSettingsRow>(
        `SELECT * FROM ${table} WHERE id = 1`,
      );
      if (!res.rows[0]) {
        throw new Error(
          'No existe la fila singleton (id=1) en system_settings. Ejecuta las migraciones primero.',
        );
      }
      printRow(res.rows[0]);
      return;
    }

    if (command === 'set-map') {
      const updates = parseSetMapArgs(rest);
      const sets: string[] = [];
      const params: unknown[] = [];

      if (updates.mapPmtilesUrl !== undefined) {
        params.push(updates.mapPmtilesUrl);
        sets.push(`map_pmtiles_url = $${params.length}`);
      }
      if (updates.mapGlyphsUrl !== undefined) {
        params.push(updates.mapGlyphsUrl);
        sets.push(`map_glyphs_url = $${params.length}`);
      }
      if (updates.mapSpritesUrl !== undefined) {
        params.push(updates.mapSpritesUrl);
        sets.push(`map_sprites_url = $${params.length}`);
      }
      if (updates.mapMaxZoom !== undefined) {
        params.push(updates.mapMaxZoom);
        sets.push(`map_max_zoom = $${params.length}`);
      }
      sets.push(`updated_at = NOW()`);

      const res = await pool.query<SystemSettingsRow>(
        `UPDATE ${table} SET ${sets.join(', ')} WHERE id = 1 RETURNING *`,
        params,
      );
      if (!res.rows[0]) {
        throw new Error(
          'No se encontró la fila singleton (id=1) en system_settings. Ejecuta las migraciones primero.',
        );
      }
      console.log('Configuración de mapa actualizada correctamente.');
      printRow(res.rows[0]);
      console.log(
        '\nNota: el caché en memoria del backend vence automáticamente a los 10 minutos fijos (o antes si un cliente consulta /system-settings/map?refresh=true tras el cooldown de 30 s).',
      );
      return;
    }

    throw new Error(`Comando desconocido: "${command}"`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`Error: ${message}`);
  process.exit(1);
});
