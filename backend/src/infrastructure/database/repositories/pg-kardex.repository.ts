import { Inject, Injectable } from '@nestjs/common';
import { VehicleKardexType } from '../../../domain/enums/kardex.enum';
import {
  KardexRepositoryPort,
  VehicleKardexFilter,
  VehicleKardexRecord,
} from '../../../domain/ports/kardex-repository.port';
import { DatabaseService } from '../database.service';

interface VehicleKardexRow {
  id: string;
  branch_id: string;
  event_date: Date;
  movement_type: VehicleKardexType;
  reason: string;
  mobile_unit_id: string;
  mobile_number: string;
  previous_mobile_number: string | null;
  primary_vehicle_id: string;
  primary_vehicle_plate: string;
  primary_vehicle_brand_name: string;
  primary_vehicle_model_name: string;
  incoming_vehicle_id: string | null;
  incoming_vehicle_plate: string | null;
  incoming_vehicle_brand_name: string | null;
  incoming_vehicle_model_name: string | null;
  outgoing_vehicle_id: string | null;
  outgoing_vehicle_plate: string | null;
  outgoing_vehicle_brand_name: string | null;
  outgoing_vehicle_model_name: string | null;
  recorded_by_user_id: string;
  recorded_by_first_name: string;
  recorded_by_last_name: string;
}

function mapVehicleKardexRow(row: VehicleKardexRow): VehicleKardexRecord {
  return {
    id: row.id,
    branchId: row.branch_id,
    eventDate: new Date(row.event_date),
    movementType: row.movement_type,
    reason: row.reason,
    mobileUnitId: row.mobile_unit_id,
    mobileNumber: row.mobile_number,
    previousMobileNumber: row.previous_mobile_number,
    primaryVehicle: {
      id: row.primary_vehicle_id,
      plate: row.primary_vehicle_plate,
      brandName: row.primary_vehicle_brand_name,
      modelName: row.primary_vehicle_model_name,
    },
    incomingVehicle:
      row.incoming_vehicle_id &&
      row.incoming_vehicle_plate &&
      row.incoming_vehicle_brand_name &&
      row.incoming_vehicle_model_name
        ? {
            id: row.incoming_vehicle_id,
            plate: row.incoming_vehicle_plate,
            brandName: row.incoming_vehicle_brand_name,
            modelName: row.incoming_vehicle_model_name,
          }
        : null,
    outgoingVehicle:
      row.outgoing_vehicle_id &&
      row.outgoing_vehicle_plate &&
      row.outgoing_vehicle_brand_name &&
      row.outgoing_vehicle_model_name
        ? {
            id: row.outgoing_vehicle_id,
            plate: row.outgoing_vehicle_plate,
            brandName: row.outgoing_vehicle_brand_name,
            modelName: row.outgoing_vehicle_model_name,
          }
        : null,
    recordedByUserId: row.recorded_by_user_id,
    recordedByFirstName: row.recorded_by_first_name,
    recordedByLastName: row.recorded_by_last_name,
  };
}

@Injectable()
export class PgKardexRepository extends KardexRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  async findVehicleKardex(
    filter: VehicleKardexFilter,
  ): Promise<VehicleKardexRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`vk.branch_id = $${params.length}`);
    }

    if (filter.vehicleId) {
      params.push(filter.vehicleId);
      const p = `$${params.length}`;
      conditions.push(
        `(vk.primary_vehicle_id = ${p} OR vk.incoming_vehicle_id = ${p} OR vk.outgoing_vehicle_id = ${p})`,
      );
    }

    if (filter.plate) {
      params.push(`%${filter.plate}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(pv.plate ILIKE ${p} OR iv.plate ILIKE ${p} OR ov.plate ILIKE ${p})`,
      );
    }

    if (filter.brandModel) {
      params.push(`%${filter.brandModel}%`);
      const p = `$${params.length}`;
      conditions.push(
        `((pvb.name || ' ' || pvm.name) ILIKE ${p} OR (ivb.name || ' ' || ivm.name) ILIKE ${p} OR (ovb.name || ' ' || ovm.name) ILIKE ${p})`,
      );
    }

    if (filter.reason) {
      params.push(`%${filter.reason}%`);
      conditions.push(`vk.reason ILIKE $${params.length}`);
    }

    if (filter.movementType) {
      params.push(filter.movementType);
      conditions.push(`vk.movement_type = $${params.length}`);
    }

    if (filter.fromDate) {
      params.push(filter.fromDate.toISOString());
      conditions.push(`vk.event_date >= $${params.length}::timestamptz`);
    }

    if (filter.toDate) {
      params.push(filter.toDate.toISOString());
      conditions.push(`vk.event_date <= $${params.length}::timestamptz`);
    }

    if (filter.cursor) {
      params.push(filter.cursor.eventDate.toISOString(), filter.cursor.id);
      const dateParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(vk.event_date, vk.id) < (${dateParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let limitClause = '';
    if (filter.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 101));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<VehicleKardexRow>(
      `
      SELECT
        vk.id,
        vk.branch_id,
        vk.event_date,
        vk.movement_type,
        vk.reason,
        vk.mobile_unit_id,
        vk.mobile_number,
        vk.previous_mobile_number,
        vk.primary_vehicle_id,
        pv.plate AS primary_vehicle_plate,
        pvb.name AS primary_vehicle_brand_name,
        pvm.name AS primary_vehicle_model_name,
        vk.incoming_vehicle_id,
        iv.plate AS incoming_vehicle_plate,
        ivb.name AS incoming_vehicle_brand_name,
        ivm.name AS incoming_vehicle_model_name,
        vk.outgoing_vehicle_id,
        ov.plate AS outgoing_vehicle_plate,
        ovb.name AS outgoing_vehicle_brand_name,
        ovm.name AS outgoing_vehicle_model_name,
        vk.recorded_by_user_id,
        u.first_name AS recorded_by_first_name,
        u.last_name AS recorded_by_last_name
      FROM ${this.db.table('vehicle_kardex')} vk
      INNER JOIN ${this.db.table('vehicles')} pv ON pv.id = vk.primary_vehicle_id
      INNER JOIN ${this.db.table('vehicle_brands')} pvb ON pvb.id = pv.brand_id
      INNER JOIN ${this.db.table('vehicle_models')} pvm ON pvm.id = pv.model_id
      LEFT JOIN ${this.db.table('vehicles')} iv ON iv.id = vk.incoming_vehicle_id
      LEFT JOIN ${this.db.table('vehicle_brands')} ivb ON ivb.id = iv.brand_id
      LEFT JOIN ${this.db.table('vehicle_models')} ivm ON ivm.id = iv.model_id
      LEFT JOIN ${this.db.table('vehicles')} ov ON ov.id = vk.outgoing_vehicle_id
      LEFT JOIN ${this.db.table('vehicle_brands')} ovb ON ovb.id = ov.brand_id
      LEFT JOIN ${this.db.table('vehicle_models')} ovm ON ovm.id = ov.model_id
      INNER JOIN ${this.db.table('users')} u ON u.id = vk.recorded_by_user_id
      ${whereClause}
      ORDER BY vk.event_date DESC, vk.id DESC
      ${limitClause}
      `,
      params,
    );

    return res.rows.map(mapVehicleKardexRow);
  }
}
