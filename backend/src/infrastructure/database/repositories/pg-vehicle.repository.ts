import { Inject, Injectable } from '@nestjs/common';
import { Vehicle, VehiclePhoto } from '../../../domain/entities/vehicle.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  VehicleFilter,
  VehicleRepositoryPort,
} from '../../../domain/ports/vehicle-repository.port';
import { DatabaseService } from '../database.service';

interface VehiclePhotoJsonRow {
  tag: VehiclePhotoTag;
  photoUrl: string;
  updatedAt: string;
}

interface VehicleRow {
  id: string;
  branch_id: string;
  brand_id: string;
  brand_name: string;
  model_id: string;
  model_name: string;
  plate: string;
  year: number;
  color: string;
  photo_url: string | null;
  photos: VehiclePhotoJsonRow[] | null;
  status: VehicleStatus;
  is_assigned: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapVehicleRow(row: VehicleRow): Vehicle {
  const photos: VehiclePhoto[] = (row.photos ?? []).map((p) => ({
    tag: p.tag,
    photoUrl: p.photoUrl,
    updatedAt: new Date(p.updatedAt),
  }));

  return new Vehicle({
    id: row.id,
    branchId: row.branch_id,
    brandId: row.brand_id,
    brandName: row.brand_name,
    modelId: row.model_id,
    modelName: row.model_name,
    plate: row.plate,
    year: Number(row.year),
    color: row.color,
    photoUrl: row.photo_url,
    photos,
    status: row.status,
    isAssigned: row.is_assigned,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

@Injectable()
export class PgVehicleRepository extends VehicleRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private baseSelectSql(): string {
    return `
      SELECT
        v.*,
        b.name AS brand_name,
        m.name AS model_name,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'tag', vp.tag,
                'photoUrl', vp.photo_url,
                'updatedAt', vp.updated_at
              )
              ORDER BY vp.tag ASC
            )
            FROM ${this.db.table('vehicle_photos')} vp
            WHERE vp.vehicle_id = v.id
          ),
          '[]'::json
        ) AS photos
      FROM ${this.db.table('vehicles')} v
      INNER JOIN ${this.db.table('vehicle_brands')} b ON b.id = v.brand_id
      INNER JOIN ${this.db.table('vehicle_models')} m ON m.id = v.model_id
    `;
  }

  private baseListSelectSql(): string {
    return `
      SELECT
        v.*,
        b.name AS brand_name,
        m.name AS model_name,
        '[]'::json AS photos
      FROM ${this.db.table('vehicles')} v
      INNER JOIN ${this.db.table('vehicle_brands')} b ON b.id = v.brand_id
      INNER JOIN ${this.db.table('vehicle_models')} m ON m.id = v.model_id
    `;
  }

  async findById(id: string): Promise<Vehicle | null> {
    const res = await this.db.query<VehicleRow>(
      `${this.baseSelectSql()} WHERE v.id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapVehicleRow(res.rows[0]) : null;
  }

  async findByNormalizedPlate(plateKey: string): Promise<Vehicle | null> {
    const res = await this.db.query<VehicleRow>(
      `
      ${this.baseSelectSql()}
      WHERE REGEXP_REPLACE(UPPER(v.plate), '[^A-Z0-9]', '', 'g') = $1
      LIMIT 1
      `,
      [plateKey],
    );
    return res.rows[0] ? mapVehicleRow(res.rows[0]) : null;
  }

  async findAll(filter: VehicleFilter): Promise<Vehicle[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`v.branch_id = $${params.length}`);
    }

    if (filter.onlyAvailable) {
      conditions.push(`v.status = 'ACTIVE'`);
      conditions.push(`v.is_assigned = FALSE`);
    } else if (filter.status) {
      params.push(filter.status);
      conditions.push(`v.status = $${params.length}`);
    }

    if (filter.brandId) {
      params.push(filter.brandId);
      conditions.push(`v.brand_id = $${params.length}`);
    }

    if (filter.modelId) {
      params.push(filter.modelId);
      conditions.push(`v.model_id = $${params.length}`);
    }

    if (filter.search) {
      params.push(`%${filter.search}%`);
      const p = `$${params.length}`;
      conditions.push(`v.plate ILIKE ${p}`);
    }

    if (filter.cursor) {
      params.push(filter.cursor.createdAt.toISOString(), filter.cursor.id);
      const createdAtParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(v.created_at, v.id) < (${createdAtParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let limitClause = '';
    if (filter.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 101));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<VehicleRow>(
      `
      ${this.baseListSelectSql()}
      ${whereClause}
      ORDER BY v.created_at DESC, v.id DESC
      ${limitClause}
      `,
      params,
    );
    return res.rows.map(mapVehicleRow);
  }

  async create(input: CreateVehicleInput): Promise<Vehicle> {
    const inserted = await this.db.query<{ id: string }>(
      `
      INSERT INTO ${this.db.table('vehicles')} (
        branch_id, brand_id, model_id, plate, year, color, photo_url
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
      `,
      [
        input.branchId,
        input.brandId,
        input.modelId,
        input.plate,
        input.year,
        input.color,
        input.photoUrl ?? null,
      ],
    );

    const created = await this.findById(inserted.rows[0].id);
    if (!created) {
      throw new Error('Error recuperando el vehículo recién creado.');
    }
    return created;
  }

  async update(id: string, input: UpdateVehicleInput): Promise<Vehicle> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.brandId !== undefined) {
      params.push(input.brandId);
      sets.push(`brand_id = $${params.length}`);
    }
    if (input.modelId !== undefined) {
      params.push(input.modelId);
      sets.push(`model_id = $${params.length}`);
    }
    if (input.plate !== undefined) {
      params.push(input.plate);
      sets.push(`plate = $${params.length}`);
    }
    if (input.year !== undefined) {
      params.push(input.year);
      sets.push(`year = $${params.length}`);
    }
    if (input.color !== undefined) {
      params.push(input.color);
      sets.push(`color = $${params.length}`);
    }
    if (input.photoUrl !== undefined) {
      params.push(input.photoUrl);
      sets.push(`photo_url = $${params.length}`);
    }
    if (input.status !== undefined) {
      params.push(input.status);
      sets.push(`status = $${params.length}`);
    }

    if (sets.length > 0) {
      params.push(id);
      await this.db.query(
        `
        UPDATE ${this.db.table('vehicles')}
        SET ${sets.join(', ')}
        WHERE id = $${params.length}
        `,
        params,
      );
    }

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Vehículo ${id} no encontrado.`);
    }
    return updated;
  }

  async upsertPhoto(
    id: string,
    tag: VehiclePhotoTag,
    photoUrl: string,
    previousTagPhotoUrl: string | null = null,
  ): Promise<Vehicle> {
    await this.db.query(
      `
      INSERT INTO ${this.db.table('vehicle_photos')} (vehicle_id, tag, photo_url)
      VALUES ($1, $2, $3)
      ON CONFLICT (vehicle_id, tag)
      DO UPDATE SET photo_url = EXCLUDED.photo_url, updated_at = NOW()
      `,
      [id, tag, photoUrl],
    );

    if (tag === VehiclePhotoTag.FRONT) {
      await this.db.query(
        `UPDATE ${this.db.table('vehicles')} SET photo_url = $1 WHERE id = $2`,
        [photoUrl, id],
      );
    } else {
      await this.db.query(
        `
        UPDATE ${this.db.table('vehicles')} v
        SET photo_url = COALESCE(
          (
            SELECT vp.photo_url
            FROM ${this.db.table('vehicle_photos')} vp
            WHERE vp.vehicle_id = v.id AND vp.tag = 'FRONT'
            LIMIT 1
          ),
          CASE
            WHEN v.photo_url IS NULL OR ($2::text IS NOT NULL AND v.photo_url = $2::text) THEN $1
            ELSE v.photo_url
          END
        )
        WHERE v.id = $3
        `,
        [photoUrl, previousTagPhotoUrl, id],
      );
    }

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Vehículo ${id} no encontrado.`);
    }
    return updated;
  }

  async setAssigned(id: string, isAssigned: boolean): Promise<Vehicle> {
    await this.db.query(
      `UPDATE ${this.db.table('vehicles')} SET is_assigned = $1 WHERE id = $2`,
      [isAssigned, id],
    );
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Vehículo ${id} no encontrado.`);
    }
    return updated;
  }
}
