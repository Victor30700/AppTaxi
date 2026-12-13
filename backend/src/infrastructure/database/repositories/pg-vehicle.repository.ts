import { Inject, Injectable } from '@nestjs/common';
import { Vehicle, VehiclePhoto } from '../../../domain/entities/vehicle.entity';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import { VerificationStatus } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  CreateVehicleInput,
  UpdateVehicleInput,
  UpsertVehiclePhotoOptions,
  VehicleFilter,
  VehicleRepositoryPort,
} from '../../../domain/ports/vehicle-repository.port';
import { DatabaseService } from '../database.service';

interface VehiclePhotoJsonRow {
  id: string;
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
  has_plate_photo?: boolean;
  status: VehicleStatus;
  plate_verification_status: VerificationStatus;
  plate_verification_notes: string | null;
  plate_verified_at: Date | null;
  plate_verified_by_user_id: string | null;
  is_assigned: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapVehicleRow(row: VehicleRow): Vehicle {
  const photos: VehiclePhoto[] = (row.photos ?? []).map((p) => ({
    id: p.id,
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
    hasPlatePhoto:
      row.has_plate_photo !== undefined
        ? Boolean(row.has_plate_photo)
        : photos.some((p) => p.tag === VehiclePhotoTag.PLATE),
    status: row.status,
    plateVerificationStatus: row.plate_verification_status,
    plateVerificationNotes: row.plate_verification_notes,
    plateVerifiedAt: row.plate_verified_at
      ? new Date(row.plate_verified_at)
      : null,
    plateVerifiedByUserId: row.plate_verified_by_user_id,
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
                'id', vp.id,
                'tag', vp.tag,
                'photoUrl', vp.photo_url,
                'updatedAt', vp.updated_at
              )
              ORDER BY vp.tag ASC
            )
            FROM ${this.db.table('vehicle_photos')} vp
            WHERE vp.vehicle_id = v.id AND vp.is_current = TRUE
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
        '[]'::json AS photos,
        EXISTS (
          SELECT 1
          FROM ${this.db.table('vehicle_photos')} vp_plate
          WHERE vp_plate.vehicle_id = v.id
            AND vp_plate.tag = 'PLATE'
            AND vp_plate.is_current = TRUE
        ) AS has_plate_photo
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

  async findPendingPlateVerifications(limit: number): Promise<Vehicle[]> {
    const safeLimit = Math.max(1, Math.min(limit, 50));
    const res = await this.db.query<VehicleRow>(
      `
      ${this.baseSelectSql()}
      WHERE v.plate_verification_status = 'PENDING'
        AND EXISTS (
          SELECT 1
          FROM ${this.db.table('vehicle_photos')} vp_req
          WHERE vp_req.vehicle_id = v.id
            AND vp_req.tag = 'PLATE'
            AND vp_req.is_current = TRUE
        )
      ORDER BY v.updated_at ASC, v.id ASC
      LIMIT $1
      `,
      [safeLimit],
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
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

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
      if (input.plateVerificationStatus !== undefined) {
        params.push(input.plateVerificationStatus);
        sets.push(`plate_verification_status = $${params.length}`);
      }
      if (input.plateVerificationNotes !== undefined) {
        params.push(input.plateVerificationNotes);
        sets.push(`plate_verification_notes = $${params.length}`);
      }
      if (input.plateVerifiedAt !== undefined) {
        params.push(input.plateVerifiedAt);
        sets.push(`plate_verified_at = $${params.length}`);
      }
      if (input.plateVerifiedByUserId !== undefined) {
        params.push(input.plateVerifiedByUserId);
        sets.push(`plate_verified_by_user_id = $${params.length}`);
      }

      if (sets.length > 0) {
        params.push(id);
        await client.query(
          `
          UPDATE ${this.db.table('vehicles')}
          SET ${sets.join(', ')}
          WHERE id = $${params.length}
          `,
          params,
        );
      }

      if (input.archiveCurrentPlatePhoto) {
        await client.query(
          `
          UPDATE ${this.db.table('vehicle_photos')}
          SET is_current = FALSE, archived_at = NOW()
          WHERE vehicle_id = $1 AND tag = 'PLATE' AND is_current = TRUE
          `,
          [id],
        );
      }

      for (const entry of input.vehicleKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('vehicle_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, primary_vehicle_id, outgoing_vehicle_id, incoming_vehicle_id,
            reason, changed_field, previous_value, new_value,
            previous_photo_id, new_photo_id, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
          `,
          [
            entry.branchId,
            entry.mobileUnitId ?? null,
            entry.mobileNumber ?? null,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.primaryVehicleId,
            entry.outgoingVehicleId ?? null,
            entry.incomingVehicleId ?? null,
            entry.reason,
            entry.changedField ?? null,
            entry.previousValue ?? null,
            entry.newValue ?? null,
            entry.previousPhotoId ?? null,
            entry.newPhotoId ?? null,
            entry.recordedByUserId,
          ],
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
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
    options: UpsertVehiclePhotoOptions = {},
  ): Promise<{ vehicle: Vehicle; photoId: string }> {
    const client = await this.db.getClient();
    let newPhotoId: string;
    try {
      await client.query('BEGIN');

      if (options.archivePrevious) {
        await client.query(
          `
          UPDATE ${this.db.table('vehicle_photos')}
          SET is_current = FALSE, archived_at = NOW()
          WHERE vehicle_id = $1 AND tag = $2 AND is_current = TRUE
          `,
          [id, tag],
        );

        const inserted = await client.query<{ id: string }>(
          `
          INSERT INTO ${this.db.table('vehicle_photos')} (vehicle_id, tag, photo_url, is_current)
          VALUES ($1, $2, $3, TRUE)
          RETURNING id
          `,
          [id, tag, photoUrl],
        );
        newPhotoId = inserted.rows[0].id;
      } else {
        const upserted = await client.query<{ id: string }>(
          `
          INSERT INTO ${this.db.table('vehicle_photos')} (vehicle_id, tag, photo_url, is_current)
          VALUES ($1, $2, $3, TRUE)
          ON CONFLICT (vehicle_id, tag) WHERE is_current = TRUE
          DO UPDATE SET photo_url = EXCLUDED.photo_url, updated_at = NOW()
          RETURNING id
          `,
          [id, tag, photoUrl],
        );
        newPhotoId = upserted.rows[0].id;
      }

      if (tag === VehiclePhotoTag.FRONT) {
        await client.query(
          `UPDATE ${this.db.table('vehicles')} SET photo_url = $1 WHERE id = $2`,
          [photoUrl, id],
        );
      } else {
        await client.query(
          `
          UPDATE ${this.db.table('vehicles')} v
          SET photo_url = COALESCE(
            (
              SELECT vp.photo_url
              FROM ${this.db.table('vehicle_photos')} vp
              WHERE vp.vehicle_id = v.id AND vp.tag = 'FRONT' AND vp.is_current = TRUE
              LIMIT 1
            ),
            CASE
              WHEN v.photo_url IS NULL OR ($2::text IS NOT NULL AND v.photo_url = $2::text) THEN $1
              ELSE v.photo_url
            END
          )
          WHERE v.id = $3
          `,
          [photoUrl, options.previousTagPhotoUrl ?? null, id],
        );
      }

      if (options.resetPlateVerification) {
        await client.query(
          `
          UPDATE ${this.db.table('vehicles')}
          SET plate_verification_status = 'PENDING',
              plate_verification_notes = NULL,
              plate_verified_at = NULL,
              plate_verified_by_user_id = NULL
          WHERE id = $1
          `,
          [id],
        );
      }

      for (const entry of options.kardexEntries ?? []) {
        const resolvedNewPhotoId =
          entry.movementType === VehicleKardexType.PHOTO_UPDATE
            ? newPhotoId
            : (entry.newPhotoId ?? null);

        await client.query(
          `
          INSERT INTO ${this.db.table('vehicle_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, primary_vehicle_id, outgoing_vehicle_id, incoming_vehicle_id,
            reason, changed_field, previous_value, new_value,
            previous_photo_id, new_photo_id, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
          `,
          [
            entry.branchId,
            entry.mobileUnitId ?? null,
            entry.mobileNumber ?? null,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.primaryVehicleId,
            entry.outgoingVehicleId ?? null,
            entry.incomingVehicleId ?? null,
            entry.reason,
            entry.changedField ?? null,
            entry.previousValue ?? null,
            entry.newValue ?? null,
            entry.previousPhotoId ?? null,
            resolvedNewPhotoId,
            entry.recordedByUserId,
          ],
        );
      }

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Vehículo ${id} no encontrado.`);
    }
    return { vehicle: updated, photoId: newPhotoId };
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
