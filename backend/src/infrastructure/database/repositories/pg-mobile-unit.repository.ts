import { Inject, Injectable } from '@nestjs/common';
import {
  MobileGroup,
  MobileType,
  MobileUnit,
} from '../../../domain/entities/mobile-unit.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import { VerificationStatus } from '../../../domain/enums/user-role.enum';
import { VehicleStatus } from '../../../domain/enums/vehicle-status.enum';
import {
  CreateMobileUnitInput,
  MobileUnitFilter,
  MobileUnitListRecord,
  MobileUnitRepositoryPort,
  UpdateMobileUnitInput,
} from '../../../domain/ports/mobile-unit-repository.port';
import { DatabaseService } from '../database.service';

interface MobileGroupRow {
  id: string;
  code: string;
  name: string;
  range_start: number | null;
  range_end: number | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

interface MobileTypeRow {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

interface MobileUnitListRow {
  id: string;
  mobile_number: string;
  driver_first_name: string;
  driver_last_name: string;
  vehicle_plate: string;
  group_code: string;
  group_name: string;
  created_at: Date;
}

interface MobileUnitRow {
  id: string;
  branch_id: string;
  mobile_number: string;
  driver_id: string;
  driver_first_name: string;
  driver_last_name: string;
  driver_phone: string;
  driver_ci_number: string;
  driver_ci_complement: string | null;
  driver_ci_issued_dept: string;
  driver_verification_status: VerificationStatus;
  vehicle_id: string;
  vehicle_plate: string;
  vehicle_brand_name: string;
  vehicle_model_name: string;
  vehicle_year: number;
  vehicle_color: string;
  vehicle_photo_url: string | null;
  vehicle_status: VehicleStatus;
  vehicle_plate_verification_status: VerificationStatus;
  primary_vehicle_id: string;
  primary_vehicle_plate: string;
  primary_vehicle_brand_name: string;
  primary_vehicle_model_name: string;
  group_id: string;
  group_code: string;
  group_name: string;
  mobile_type_id: string;
  mobile_type_name: string;
  driver_is_owner: boolean;
  owner_partner_id: string | null;
  owner_driver_id: string | null;
  partner_first_name: string | null;
  partner_last_name: string | null;
  partner_phone: string | null;
  owner_driver_first_name: string | null;
  owner_driver_last_name: string | null;
  owner_driver_phone: string | null;
  entry_date: Date;
  affiliate_type: PartnerAffiliateType;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapGroupRow(row: MobileGroupRow): MobileGroup {
  return new MobileGroup({
    id: row.id,
    code: row.code,
    name: row.name,
    rangeStart: row.range_start,
    rangeEnd: row.range_end,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

function mapTypeRow(row: MobileTypeRow): MobileType {
  return new MobileType({
    id: row.id,
    name: row.name,
    description: row.description,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

function mapMobileUnitRow(row: MobileUnitRow): MobileUnit {
  const ciBase = row.driver_ci_complement
    ? `${row.driver_ci_number}-${row.driver_ci_complement}`
    : row.driver_ci_number;

  return new MobileUnit({
    id: row.id,
    branchId: row.branch_id,
    mobileNumber: row.mobile_number,
    driverId: row.driver_id,
    driverFirstName: row.driver_first_name,
    driverLastName: row.driver_last_name,
    driverPhone: row.driver_phone,
    driverCiFormatted: `${ciBase} ${row.driver_ci_issued_dept}`,
    driverVerificationStatus: row.driver_verification_status,
    vehicleId: row.vehicle_id,
    vehiclePlate: row.vehicle_plate,
    vehicleBrandName: row.vehicle_brand_name,
    vehicleModelName: row.vehicle_model_name,
    vehicleYear: Number(row.vehicle_year),
    vehicleColor: row.vehicle_color,
    vehiclePhotoUrl: row.vehicle_photo_url,
    vehicleStatus: row.vehicle_status,
    vehiclePlateVerificationStatus: row.vehicle_plate_verification_status,
    primaryVehicleId: row.primary_vehicle_id,
    primaryVehiclePlate: row.primary_vehicle_plate,
    primaryVehicleBrandName: row.primary_vehicle_brand_name,
    primaryVehicleModelName: row.primary_vehicle_model_name,
    groupId: row.group_id,
    groupCode: row.group_code,
    groupName: row.group_name,
    mobileTypeId: row.mobile_type_id,
    mobileTypeName: row.mobile_type_name,
    driverIsOwner: row.driver_is_owner,
    ownerPartnerId: row.owner_partner_id,
    ownerDriverId: row.owner_driver_id,
    ownerFirstName: row.driver_is_owner
      ? row.driver_first_name
      : row.owner_driver_id
        ? (row.owner_driver_first_name ?? '')
        : (row.partner_first_name ?? ''),
    ownerLastName: row.driver_is_owner
      ? row.driver_last_name
      : row.owner_driver_id
        ? (row.owner_driver_last_name ?? '')
        : (row.partner_last_name ?? ''),
    ownerPhone: row.driver_is_owner
      ? row.driver_phone
      : row.owner_driver_id
        ? (row.owner_driver_phone ?? '')
        : (row.partner_phone ?? ''),
    entryDate: new Date(row.entry_date),
    affiliateType: row.affiliate_type,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

@Injectable()
export class PgMobileUnitRepository extends MobileUnitRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private baseSelectSql(): string {
    return `
      SELECT
        mu.*,
        u.first_name AS driver_first_name,
        u.last_name AS driver_last_name,
        u.phone AS driver_phone,
        dp.ci_number AS driver_ci_number,
        dp.ci_complement AS driver_ci_complement,
        dp.ci_issued_dept AS driver_ci_issued_dept,
        dp.verification_status AS driver_verification_status,
        v.plate AS vehicle_plate,
        vb.name AS vehicle_brand_name,
        vm.name AS vehicle_model_name,
        v.year AS vehicle_year,
        v.color AS vehicle_color,
        v.photo_url AS vehicle_photo_url,
        v.status AS vehicle_status,
        v.plate_verification_status AS vehicle_plate_verification_status,
        pv.plate AS primary_vehicle_plate,
        pvb.name AS primary_vehicle_brand_name,
        pvm.name AS primary_vehicle_model_name,
        mg.code AS group_code,
        mg.name AS group_name,
        mt.name AS mobile_type_name,
        p.first_name AS partner_first_name,
        p.last_name AS partner_last_name,
        p.phone AS partner_phone,
        od.first_name AS owner_driver_first_name,
        od.last_name AS owner_driver_last_name,
        od.phone AS owner_driver_phone
      FROM ${this.db.table('mobile_units')} mu
      INNER JOIN ${this.db.table('users')} u ON u.id = mu.driver_id
      INNER JOIN ${this.db.table('driver_profiles')} dp ON dp.user_id = mu.driver_id
      INNER JOIN ${this.db.table('vehicles')} v ON v.id = mu.vehicle_id
      INNER JOIN ${this.db.table('vehicle_brands')} vb ON vb.id = v.brand_id
      INNER JOIN ${this.db.table('vehicle_models')} vm ON vm.id = v.model_id
      INNER JOIN ${this.db.table('vehicles')} pv ON pv.id = mu.primary_vehicle_id
      INNER JOIN ${this.db.table('vehicle_brands')} pvb ON pvb.id = pv.brand_id
      INNER JOIN ${this.db.table('vehicle_models')} pvm ON pvm.id = pv.model_id
      INNER JOIN ${this.db.table('mobile_groups')} mg ON mg.id = mu.group_id
      INNER JOIN ${this.db.table('mobile_types')} mt ON mt.id = mu.mobile_type_id
      LEFT JOIN ${this.db.table('partners')} p ON p.id = mu.owner_partner_id
      LEFT JOIN ${this.db.table('users')} od ON od.id = mu.owner_driver_id
    `;
  }

  async findAllGroups(): Promise<MobileGroup[]> {
    const res = await this.db.query<MobileGroupRow>(
      `SELECT * FROM ${this.db.table('mobile_groups')} WHERE is_active = TRUE ORDER BY UPPER(code) ASC`,
    );
    return res.rows.map(mapGroupRow);
  }

  async findGroupById(id: string): Promise<MobileGroup | null> {
    const res = await this.db.query<MobileGroupRow>(
      `SELECT * FROM ${this.db.table('mobile_groups')} WHERE id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapGroupRow(res.rows[0]) : null;
  }

  async findGroupByCode(code: string): Promise<MobileGroup | null> {
    const res = await this.db.query<MobileGroupRow>(
      `SELECT * FROM ${this.db.table('mobile_groups')} WHERE UPPER(TRIM(code)) = UPPER(TRIM($1)) LIMIT 1`,
      [code],
    );
    return res.rows[0] ? mapGroupRow(res.rows[0]) : null;
  }

  async findOverlappingGroupRange(
    rangeStart: number,
    rangeEnd: number,
    excludeId?: string,
  ): Promise<MobileGroup | null> {
    const params: unknown[] = [rangeStart, rangeEnd];
    let excludeClause = '';
    if (excludeId) {
      params.push(excludeId);
      excludeClause = `AND id <> $${params.length}`;
    }

    const res = await this.db.query<MobileGroupRow>(
      `
      SELECT *
      FROM ${this.db.table('mobile_groups')}
      WHERE is_active = TRUE
        AND range_start IS NOT NULL
        AND range_end IS NOT NULL
        AND range_start <= $2
        AND range_end >= $1
        ${excludeClause}
      LIMIT 1
      `,
      params,
    );
    return res.rows[0] ? mapGroupRow(res.rows[0]) : null;
  }

  async createGroup(
    code: string,
    name: string,
    rangeStart: number | null,
    rangeEnd: number | null,
  ): Promise<MobileGroup> {
    const res = await this.db.query<MobileGroupRow>(
      `
      INSERT INTO ${this.db.table('mobile_groups')} (code, name, range_start, range_end)
      VALUES ($1, $2, $3, $4)
      RETURNING *
      `,
      [code, name, rangeStart, rangeEnd],
    );
    return mapGroupRow(res.rows[0]);
  }

  async updateGroup(
    id: string,
    input: {
      name?: string;
      rangeStart?: number | null;
      rangeEnd?: number | null;
      isActive?: boolean;
    },
  ): Promise<MobileGroup | null> {
    const existing = await this.findGroupById(id);
    if (!existing) {
      return null;
    }

    const nextName = input.name !== undefined ? input.name : existing.name;
    const nextRangeStart =
      input.rangeStart !== undefined ? input.rangeStart : existing.rangeStart;
    const nextRangeEnd =
      input.rangeEnd !== undefined ? input.rangeEnd : existing.rangeEnd;
    const nextIsActive =
      input.isActive !== undefined ? input.isActive : existing.isActive;

    const res = await this.db.query<MobileGroupRow>(
      `
      UPDATE ${this.db.table('mobile_groups')}
      SET
        name = $2,
        range_start = $3,
        range_end = $4,
        is_active = $5,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id, nextName, nextRangeStart, nextRangeEnd, nextIsActive],
    );
    return res.rows[0] ? mapGroupRow(res.rows[0]) : null;
  }

  async findAllTypes(): Promise<MobileType[]> {
    const res = await this.db.query<MobileTypeRow>(
      `SELECT * FROM ${this.db.table('mobile_types')} WHERE is_active = TRUE ORDER BY LOWER(name) ASC`,
    );
    return res.rows.map(mapTypeRow);
  }

  async findTypeById(id: string): Promise<MobileType | null> {
    const res = await this.db.query<MobileTypeRow>(
      `SELECT * FROM ${this.db.table('mobile_types')} WHERE id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapTypeRow(res.rows[0]) : null;
  }

  async findTypeByName(name: string): Promise<MobileType | null> {
    const res = await this.db.query<MobileTypeRow>(
      `SELECT * FROM ${this.db.table('mobile_types')} WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) LIMIT 1`,
      [name],
    );
    return res.rows[0] ? mapTypeRow(res.rows[0]) : null;
  }

  async createType(
    name: string,
    description: string | null,
  ): Promise<MobileType> {
    const res = await this.db.query<MobileTypeRow>(
      `
      INSERT INTO ${this.db.table('mobile_types')} (name, description)
      VALUES ($1, $2)
      RETURNING *
      `,
      [name, description],
    );
    return mapTypeRow(res.rows[0]);
  }

  async findById(id: string): Promise<MobileUnit | null> {
    const res = await this.db.query<MobileUnitRow>(
      `${this.baseSelectSql()} WHERE mu.id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapMobileUnitRow(res.rows[0]) : null;
  }

  async findActiveByBranchAndNumber(
    branchId: string,
    mobileNumber: string,
  ): Promise<MobileUnit | null> {
    const res = await this.db.query<MobileUnitRow>(
      `
      ${this.baseSelectSql()}
      WHERE mu.branch_id = $1
        AND UPPER(TRIM(mu.mobile_number)) = UPPER(TRIM($2))
        AND mu.is_active = TRUE
      LIMIT 1
      `,
      [branchId, mobileNumber],
    );
    return res.rows[0] ? mapMobileUnitRow(res.rows[0]) : null;
  }

  async findActiveByDriverId(driverId: string): Promise<MobileUnit | null> {
    const res = await this.db.query<MobileUnitRow>(
      `${this.baseSelectSql()} WHERE mu.driver_id = $1 AND mu.is_active = TRUE LIMIT 1`,
      [driverId],
    );
    return res.rows[0] ? mapMobileUnitRow(res.rows[0]) : null;
  }

  async findActiveByVehicleId(vehicleId: string): Promise<MobileUnit | null> {
    const res = await this.db.query<MobileUnitRow>(
      `${this.baseSelectSql()} WHERE mu.vehicle_id = $1 AND mu.is_active = TRUE LIMIT 1`,
      [vehicleId],
    );
    return res.rows[0] ? mapMobileUnitRow(res.rows[0]) : null;
  }

  async findActiveNumbersByBranch(branchId: string): Promise<string[]> {
    const res = await this.db.query<{ mobile_number: string }>(
      `
      SELECT mobile_number
      FROM ${this.db.table('mobile_units')}
      WHERE branch_id = $1 AND is_active = TRUE
      ORDER BY mobile_number ASC
      `,
      [branchId],
    );
    return res.rows.map((r) => r.mobile_number);
  }

  async findAll(filter: MobileUnitFilter): Promise<MobileUnitListRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`mu.branch_id = $${params.length}`);
    }
    if (filter.groupId) {
      params.push(filter.groupId);
      conditions.push(`mu.group_id = $${params.length}`);
    }
    if (filter.mobileTypeId) {
      params.push(filter.mobileTypeId);
      conditions.push(`mu.mobile_type_id = $${params.length}`);
    }
    if (filter.isActive !== undefined) {
      params.push(filter.isActive);
      conditions.push(`mu.is_active = $${params.length}`);
    }
    if (filter.search) {
      params.push(`%${filter.search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(mu.mobile_number ILIKE ${p} OR v.plate ILIKE ${p} OR dp.ci_number ILIKE ${p})`,
      );
    }
    if (filter.cursor) {
      params.push(filter.cursor.createdAt.toISOString(), filter.cursor.id);
      const createdAtParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(mu.created_at, mu.id) < (${createdAtParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let limitClause = '';
    if (filter.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 101));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<MobileUnitListRow>(
      `
      SELECT
        mu.id,
        mu.mobile_number,
        u.first_name AS driver_first_name,
        u.last_name AS driver_last_name,
        v.plate AS vehicle_plate,
        mg.code AS group_code,
        mg.name AS group_name,
        mu.created_at
      FROM ${this.db.table('mobile_units')} mu
      INNER JOIN ${this.db.table('users')} u ON u.id = mu.driver_id
      INNER JOIN ${this.db.table('driver_profiles')} dp ON dp.user_id = mu.driver_id
      INNER JOIN ${this.db.table('vehicles')} v ON v.id = mu.vehicle_id
      INNER JOIN ${this.db.table('mobile_groups')} mg ON mg.id = mu.group_id
      ${whereClause}
      ORDER BY mu.created_at DESC, mu.id DESC
      ${limitClause}
      `,
      params,
    );

    return res.rows.map((row) => ({
      id: row.id,
      mobileNumber: row.mobile_number,
      firstName: row.driver_first_name,
      lastName: row.driver_last_name,
      plate: row.vehicle_plate,
      groupCode: row.group_code,
      groupName: row.group_name,
      createdAt: new Date(row.created_at),
    }));
  }

  async create(input: CreateMobileUnitInput): Promise<MobileUnit> {
    const client = await this.db.getClient();
    let createdId: string;
    try {
      await client.query('BEGIN');
      const inserted = await client.query<{ id: string }>(
        `
        INSERT INTO ${this.db.table('mobile_units')} (
          branch_id, mobile_number, driver_id, vehicle_id, primary_vehicle_id, group_id, mobile_type_id,
          driver_is_owner, owner_partner_id, owner_driver_id, entry_date, affiliate_type
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id
        `,
        [
          input.branchId,
          input.mobileNumber,
          input.driverId,
          input.vehicleId,
          input.primaryVehicleId,
          input.groupId,
          input.mobileTypeId,
          input.driverIsOwner,
          input.ownerPartnerId,
          input.ownerDriverId,
          input.entryDate.toISOString().slice(0, 10),
          input.affiliateType,
        ],
      );
      createdId = inserted.rows[0].id;

      await client.query(
        `UPDATE ${this.db.table('vehicles')} SET is_assigned = TRUE WHERE id = $1`,
        [input.vehicleId],
      );

      for (const entry of input.vehicleKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('vehicle_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, primary_vehicle_id, outgoing_vehicle_id, incoming_vehicle_id,
            reason, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          `,
          [
            entry.branchId,
            createdId,
            entry.mobileNumber,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.primaryVehicleId,
            entry.outgoingVehicleId ?? null,
            entry.incomingVehicleId ?? null,
            entry.reason,
            entry.recordedByUserId,
          ],
        );
      }

      for (const entry of input.driverKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('driver_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, incoming_driver_id, outgoing_driver_id,
            reason, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          `,
          [
            entry.branchId,
            createdId,
            entry.mobileNumber,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.incomingDriverId ?? null,
            entry.outgoingDriverId ?? null,
            entry.reason,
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

    const created = await this.findById(createdId);
    if (!created) {
      throw new Error('Error recuperando el móvil recién creado.');
    }
    return created;
  }

  async update(
    id: string,
    input: UpdateMobileUnitInput,
    previousVehicleId: string,
  ): Promise<MobileUnit> {
    const client = await this.db.getClient();
    try {
      await client.query('BEGIN');

      const sets: string[] = [];
      const params: unknown[] = [];

      if (input.mobileNumber !== undefined) {
        params.push(input.mobileNumber);
        sets.push(`mobile_number = $${params.length}`);
      }
      if (input.driverId !== undefined) {
        params.push(input.driverId);
        sets.push(`driver_id = $${params.length}`);
      }
      if (input.vehicleId !== undefined) {
        params.push(input.vehicleId);
        sets.push(`vehicle_id = $${params.length}`);
      }
      if (input.primaryVehicleId !== undefined) {
        params.push(input.primaryVehicleId);
        sets.push(`primary_vehicle_id = $${params.length}`);
      }
      if (input.groupId !== undefined) {
        params.push(input.groupId);
        sets.push(`group_id = $${params.length}`);
      }
      if (input.mobileTypeId !== undefined) {
        params.push(input.mobileTypeId);
        sets.push(`mobile_type_id = $${params.length}`);
      }
      if (input.driverIsOwner !== undefined) {
        params.push(input.driverIsOwner);
        sets.push(`driver_is_owner = $${params.length}`);
      }
      if (input.ownerPartnerId !== undefined) {
        params.push(input.ownerPartnerId);
        sets.push(`owner_partner_id = $${params.length}`);
      }
      if (input.ownerDriverId !== undefined) {
        params.push(input.ownerDriverId);
        sets.push(`owner_driver_id = $${params.length}`);
      }
      if (input.entryDate !== undefined) {
        params.push(input.entryDate.toISOString().slice(0, 10));
        sets.push(`entry_date = $${params.length}`);
      }
      if (input.affiliateType !== undefined) {
        params.push(input.affiliateType);
        sets.push(`affiliate_type = $${params.length}`);
      }
      if (input.isActive !== undefined) {
        params.push(input.isActive);
        sets.push(`is_active = $${params.length}`);
      }

      if (sets.length > 0) {
        params.push(id);
        await client.query(
          `
          UPDATE ${this.db.table('mobile_units')}
          SET ${sets.join(', ')}
          WHERE id = $${params.length}
          `,
          params,
        );
      }

      const nextVehicleId = input.vehicleId ?? previousVehicleId;
      if (nextVehicleId !== previousVehicleId) {
        await client.query(
          `UPDATE ${this.db.table('vehicles')} SET is_assigned = FALSE WHERE id = $1`,
          [previousVehicleId],
        );
      }

      if (input.isActive === false) {
        await client.query(
          `UPDATE ${this.db.table('vehicles')} SET is_assigned = FALSE WHERE id = $1`,
          [nextVehicleId],
        );
      } else if (input.isActive === true || nextVehicleId !== previousVehicleId) {
        await client.query(
          `UPDATE ${this.db.table('vehicles')} SET is_assigned = TRUE WHERE id = $1`,
          [nextVehicleId],
        );
      }

      for (const entry of input.vehicleKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('vehicle_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, primary_vehicle_id, outgoing_vehicle_id, incoming_vehicle_id,
            reason, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          `,
          [
            entry.branchId,
            id,
            entry.mobileNumber,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.primaryVehicleId,
            entry.outgoingVehicleId ?? null,
            entry.incomingVehicleId ?? null,
            entry.reason,
            entry.recordedByUserId,
          ],
        );
      }

      for (const entry of input.driverKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('driver_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, incoming_driver_id, outgoing_driver_id,
            reason, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          `,
          [
            entry.branchId,
            id,
            entry.mobileNumber,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.incomingDriverId ?? null,
            entry.outgoingDriverId ?? null,
            entry.reason,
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
      throw new Error(`Móvil ${id} no encontrado.`);
    }
    return updated;
  }
}
