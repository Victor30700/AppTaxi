import { Inject, Injectable } from '@nestjs/common';
import { PoolClient } from 'pg';
import { GeoPoint, Zone } from '../../../domain/entities/zone.entity';
import { ValidationDomainException } from '../../../domain/exceptions/domain.exception';
import {
  CreateZoneInput,
  ListZonesFilter,
  LookupZoneByPointInput,
  UpdateZoneInput,
  ZoneMutationResult,
  ZoneRepositoryPort,
} from '../../../domain/ports/zone-repository.port';
import { DatabaseService } from '../database.service';

interface ZoneRow {
  id: string;
  branch_id: string;
  name: string;
  color: string;
  is_active: boolean;
  geom_geojson: string;
  center_lat: number;
  center_lng: number;
  area_sqm: number;
  created_at: Date;
  updated_at: Date;
}

interface GeoJsonPolygon {
  type: 'Polygon';
  coordinates: number[][][];
}

interface GeometryResolutionResult {
  finalGeoJson: string;
  wasClipped: boolean;
  clippedAgainst: string[];
}

const MIN_REAL_AREA_SQM = 1.0;

@Injectable()
export class PgZoneRepository extends ZoneRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private get selectColumns(): string {
    return `
      id,
      branch_id,
      name,
      color,
      is_active,
      ST_AsGeoJSON(geom) AS geom_geojson,
      ST_Y(ST_PointOnSurface(geom))::double precision AS center_lat,
      ST_X(ST_PointOnSurface(geom))::double precision AS center_lng,
      ROUND(ST_Area(geom::geography)::numeric, 2)::double precision AS area_sqm,
      created_at,
      updated_at
    `;
  }

  private mapRow(row: ZoneRow): Zone {
    const parsed = JSON.parse(row.geom_geojson) as GeoJsonPolygon;
    const outerRing = parsed.coordinates[0] ?? [];
    const points: GeoPoint[] = outerRing.map(([lng, lat]) => ({
      lat: Number(lat),
      lng: Number(lng),
    }));

    if (
      points.length > 1 &&
      points[0].lat === points[points.length - 1].lat &&
      points[0].lng === points[points.length - 1].lng
    ) {
      points.pop();
    }

    return new Zone({
      id: row.id,
      branchId: row.branch_id,
      name: row.name,
      color: row.color,
      isActive: row.is_active,
      coordinates: points,
      center: {
        lat: Number(row.center_lat),
        lng: Number(row.center_lng),
      },
      areaSqm: Number(row.area_sqm),
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }

  private buildClosedGeoJson(rawPoints: GeoPoint[]): string {
    const cleaned: GeoPoint[] = [];
    for (const point of rawPoints) {
      const prev = cleaned[cleaned.length - 1];
      if (!prev || prev.lat !== point.lat || prev.lng !== point.lng) {
        cleaned.push({ lat: point.lat, lng: point.lng });
      }
    }

    if (
      cleaned.length > 1 &&
      cleaned[0].lat === cleaned[cleaned.length - 1].lat &&
      cleaned[0].lng === cleaned[cleaned.length - 1].lng
    ) {
      cleaned.pop();
    }

    if (cleaned.length < 3) {
      throw new ValidationDomainException(
        'El polígono debe tener al menos 3 puntos distintos.',
      );
    }

    const ring = [...cleaned, cleaned[0]].map((p) => [p.lng, p.lat]);
    return JSON.stringify({
      type: 'Polygon',
      coordinates: [ring],
    });
  }

  private async resolvePolygonGeometry(
    client: PoolClient,
    branchId: string,
    rawGeoJson: string,
    autoClip: boolean,
    excludeZoneId?: string,
  ): Promise<GeometryResolutionResult> {
    const validationRes = await client.query<{
      is_valid: boolean;
      area_sqm: number;
    }>(
      `
      WITH candidate AS (
        SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS g
      )
      SELECT
        ST_IsValid(g) AS is_valid,
        COALESCE(ST_Area(g::geography), 0)::double precision AS area_sqm
      FROM candidate
      `,
      [rawGeoJson],
    );

    const validation = validationRes.rows[0];
    if (!validation || !validation.is_valid) {
      throw new ValidationDomainException(
        'El polígono no es geométricamente válido (verifica que sus bordes no se crucen entre sí).',
      );
    }
    if (validation.area_sqm < MIN_REAL_AREA_SQM) {
      throw new ValidationDomainException(
        'Los puntos proporcionados no forman un área válida.',
      );
    }

    const overlapParams: unknown[] = [branchId, rawGeoJson, MIN_REAL_AREA_SQM];
    let excludeClause = '';
    if (excludeZoneId) {
      overlapParams.push(excludeZoneId);
      excludeClause = `AND z.id <> $${overlapParams.length}`;
    }

    const overlapRes = await client.query<{ name: string }>(
      `
      WITH candidate AS (
        SELECT ST_SetSRID(ST_GeomFromGeoJSON($2), 4326) AS g
      )
      SELECT z.name
      FROM ${this.db.table('zones')} z
      CROSS JOIN candidate c
      WHERE z.branch_id = $1
        AND z.is_active = TRUE
        ${excludeClause}
        AND ST_Intersects(z.geom, c.g)
        AND ST_Area(ST_Intersection(z.geom, c.g)::geography) > $3
      ORDER BY z.name ASC
      `,
      overlapParams,
    );

    const overlappingNames = overlapRes.rows.map((r) => r.name);
    if (overlappingNames.length === 0) {
      return {
        finalGeoJson: rawGeoJson,
        wasClipped: false,
        clippedAgainst: [],
      };
    }

    if (!autoClip) {
      throw new ValidationDomainException(
        `El polígono se sobrepone con las siguientes zonas activas: ${overlappingNames.join(', ')}.`,
      );
    }

    const clipRes = await client.query<{
      geom_geojson: string;
      area_sqm: number;
      interior_rings: number;
    }>(
      `
      WITH candidate AS (
        SELECT ST_SetSRID(ST_GeomFromGeoJSON($2), 4326) AS g
      ),
      neighbors AS (
        SELECT ST_Union(z.geom) AS g
        FROM ${this.db.table('zones')} z
        CROSS JOIN candidate c
        WHERE z.branch_id = $1
          AND z.is_active = TRUE
          ${excludeClause}
          AND ST_Intersects(z.geom, c.g)
          AND ST_Area(ST_Intersection(z.geom, c.g)::geography) > $3
      ),
      diff AS (
        SELECT ST_CollectionExtract(
          ST_MakeValid(ST_Difference(c.g, n.g)),
          3
        ) AS g
        FROM candidate c
        CROSS JOIN neighbors n
      ),
      parts AS (
        SELECT (ST_Dump(g)).geom AS poly
        FROM diff
        WHERE g IS NOT NULL AND NOT ST_IsEmpty(g)
      )
      SELECT
        ST_AsGeoJSON(poly) AS geom_geojson,
        ST_Area(poly::geography)::double precision AS area_sqm,
        ST_NumInteriorRings(poly)::int AS interior_rings
      FROM parts
      WHERE ST_Area(poly::geography) >= $3
      ORDER BY area_sqm DESC
      `,
      overlapParams,
    );

    if (clipRes.rows.length === 0) {
      throw new ValidationDomainException(
        `El polígono dibujado queda completamente cubierto por zonas existentes (${overlappingNames.join(', ')}).`,
      );
    }

    if (clipRes.rows.length > 1) {
      throw new ValidationDomainException(
        `Al recortar al ras de ${overlappingNames.join(', ')}, el polígono queda dividido en ${clipRes.rows.length} fragmentos separados. Redibuja la zona sin cruzar otro barrio por el medio.`,
      );
    }

    const clipped = clipRes.rows[0];
    if (clipped.interior_rings > 0) {
      throw new ValidationDomainException(
        `El polígono no puede envolver completamente a otra zona (${overlappingNames.join(', ')}) dejando un hueco interior.`,
      );
    }

    return {
      finalGeoJson: clipped.geom_geojson,
      wasClipped: true,
      clippedAgainst: overlappingNames,
    };
  }

  async findAll(filter: ListZonesFilter): Promise<Zone[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`branch_id = $${params.length}`);
    }
    if (typeof filter.isActive === 'boolean') {
      params.push(filter.isActive);
      conditions.push(`is_active = $${params.length}`);
    }
    if (filter.search) {
      params.push(`%${filter.search}%`);
      conditions.push(`name ILIKE $${params.length}`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const res = await this.db.query<ZoneRow>(
      `
      SELECT ${this.selectColumns}
      FROM ${this.db.table('zones')}
      ${whereClause}
      ORDER BY name ASC
      `,
      params,
    );
    return res.rows.map((row) => this.mapRow(row));
  }

  async findById(id: string): Promise<Zone | null> {
    const res = await this.db.query<ZoneRow>(
      `
      SELECT ${this.selectColumns}
      FROM ${this.db.table('zones')}
      WHERE id = $1
      LIMIT 1
      `,
      [id],
    );
    return res.rows[0] ? this.mapRow(res.rows[0]) : null;
  }

  async existsByBranchAndName(
    branchId: string,
    name: string,
    excludeId?: string,
  ): Promise<boolean> {
    const params: unknown[] = [branchId, name.trim()];
    let excludeClause = '';
    if (excludeId) {
      params.push(excludeId);
      excludeClause = `AND id <> $${params.length}`;
    }

    const res = await this.db.query<{ exists: boolean }>(
      `
      SELECT EXISTS(
        SELECT 1
        FROM ${this.db.table('zones')}
        WHERE branch_id = $1
          AND LOWER(TRIM(name)) = LOWER($2)
          ${excludeClause}
      ) AS exists
      `,
      params,
    );
    return Boolean(res.rows[0]?.exists);
  }

  async create(input: CreateZoneInput): Promise<ZoneMutationResult> {
    const rawGeoJson = this.buildClosedGeoJson(input.coordinates);
    const client = await this.db.getClient();

    try {
      await client.query('BEGIN');
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `zones:${input.branchId}`,
      ]);

      let resolved: GeometryResolutionResult;
      if (input.isActive) {
        resolved = await this.resolvePolygonGeometry(
          client,
          input.branchId,
          rawGeoJson,
          input.autoClip,
        );
      } else {
        const validRes = await client.query<{
          is_valid: boolean;
          area_sqm: number;
        }>(
          `
          WITH candidate AS (
            SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS g
          )
          SELECT
            ST_IsValid(g) AS is_valid,
            COALESCE(ST_Area(g::geography), 0)::double precision AS area_sqm
          FROM candidate
          `,
          [rawGeoJson],
        );
        if (
          !validRes.rows[0]?.is_valid ||
          validRes.rows[0].area_sqm < MIN_REAL_AREA_SQM
        ) {
          throw new ValidationDomainException(
            'El polígono no es geométricamente válido o no forma un área válida.',
          );
        }
        resolved = {
          finalGeoJson: rawGeoJson,
          wasClipped: false,
          clippedAgainst: [],
        };
      }

      const insertRes = await client.query<ZoneRow>(
        `
        INSERT INTO ${this.db.table('zones')} (branch_id, name, color, is_active, geom)
        VALUES ($1, $2, $3, $4, ST_SetSRID(ST_GeomFromGeoJSON($5), 4326))
        RETURNING ${this.selectColumns}
        `,
        [
          input.branchId,
          input.name.trim(),
          input.color.toUpperCase(),
          input.isActive,
          resolved.finalGeoJson,
        ],
      );

      await client.query('COMMIT');
      return {
        zone: this.mapRow(insertRes.rows[0]),
        wasClipped: resolved.wasClipped,
        clippedAgainst: resolved.clippedAgainst,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async update(
    id: string,
    input: UpdateZoneInput,
  ): Promise<ZoneMutationResult | null> {
    const client = await this.db.getClient();

    try {
      await client.query('BEGIN');

      const existingRes = await client.query<ZoneRow>(
        `
        SELECT ${this.selectColumns}
        FROM ${this.db.table('zones')}
        WHERE id = $1
        FOR UPDATE
        `,
        [id],
      );

      const existing = existingRes.rows[0];
      if (!existing) {
        await client.query('ROLLBACK');
        return null;
      }

      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [
        `zones:${existing.branch_id}`,
      ]);

      const nextIsActive = input.isActive ?? existing.is_active;
      const shouldResolveGeometry =
        input.coordinates !== undefined ||
        (input.isActive === true && !existing.is_active);

      let finalGeoJson = existing.geom_geojson;
      let wasClipped = false;
      let clippedAgainst: string[] = [];

      if (shouldResolveGeometry) {
        const candidateGeoJson = input.coordinates
          ? this.buildClosedGeoJson(input.coordinates)
          : existing.geom_geojson;

        if (nextIsActive) {
          const resolved = await this.resolvePolygonGeometry(
            client,
            existing.branch_id,
            candidateGeoJson,
            input.autoClip,
            existing.id,
          );
          finalGeoJson = resolved.finalGeoJson;
          wasClipped = resolved.wasClipped;
          clippedAgainst = resolved.clippedAgainst;
        } else {
          // Aún si está inactiva, validamos que el polígono editado sea geométricamente válido
          const validRes = await client.query<{
            is_valid: boolean;
            area_sqm: number;
          }>(
            `
            WITH candidate AS (
              SELECT ST_SetSRID(ST_GeomFromGeoJSON($1), 4326) AS g
            )
            SELECT
              ST_IsValid(g) AS is_valid,
              COALESCE(ST_Area(g::geography), 0)::double precision AS area_sqm
            FROM candidate
            `,
            [candidateGeoJson],
          );
          if (
            !validRes.rows[0]?.is_valid ||
            validRes.rows[0].area_sqm < MIN_REAL_AREA_SQM
          ) {
            throw new ValidationDomainException(
              'El polígono no es geométricamente válido o no forma un área válida.',
            );
          }
          finalGeoJson = candidateGeoJson;
        }
      }

      const updateRes = await client.query<ZoneRow>(
        `
        UPDATE ${this.db.table('zones')}
        SET
          name = $2,
          color = $3,
          is_active = $4,
          geom = ST_SetSRID(ST_GeomFromGeoJSON($5), 4326),
          updated_at = NOW()
        WHERE id = $1
        RETURNING ${this.selectColumns}
        `,
        [
          id,
          input.name !== undefined ? input.name.trim() : existing.name,
          input.color !== undefined
            ? input.color.toUpperCase()
            : existing.color,
          nextIsActive,
          finalGeoJson,
        ],
      );

      await client.query('COMMIT');
      return {
        zone: this.mapRow(updateRes.rows[0]),
        wasClipped,
        clippedAgainst,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async delete(id: string): Promise<boolean> {
    const res = await this.db.query(
      `DELETE FROM ${this.db.table('zones')} WHERE id = $1`,
      [id],
    );
    return (res.rowCount ?? 0) > 0;
  }

  async findContainingPoint(
    input: LookupZoneByPointInput,
  ): Promise<Zone | null> {
    const params: unknown[] = [input.lng, input.lat];
    let branchClause = '';
    if (input.branchId) {
      params.push(input.branchId);
      branchClause = `AND branch_id = $${params.length}`;
    }

    const res = await this.db.query<ZoneRow>(
      `
      SELECT ${this.selectColumns}
      FROM ${this.db.table('zones')}
      WHERE is_active = TRUE
        ${branchClause}
        AND ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
      ORDER BY created_at ASC
      LIMIT 1
      `,
      params,
    );
    return res.rows[0] ? this.mapRow(res.rows[0]) : null;
  }
}
