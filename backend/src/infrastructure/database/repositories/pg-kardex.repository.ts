import { Inject, Injectable } from '@nestjs/common';
import { VehiclePhotoTag } from '../../../domain/enums/fleet.enum';
import {
  DriverDocumentType,
  DriverKardexType,
  VehicleKardexType,
} from '../../../domain/enums/kardex.enum';
import {
  DriverKardexFilter,
  DriverKardexRecord,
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
  changed_field: string | null;
  previous_value: string | null;
  new_value: string | null;
  previous_photo_id: string | null;
  previous_photo_tag: VehiclePhotoTag | null;
  previous_photo_url: string | null;
  new_photo_id: string | null;
  new_photo_tag: VehiclePhotoTag | null;
  new_photo_url: string | null;
  mobile_unit_id: string | null;
  mobile_number: string | null;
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
  recorded_by_user_id: string | null;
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
    changedField: row.changed_field,
    previousValue: row.previous_value,
    newValue: row.new_value,
    previousPhoto:
      row.previous_photo_id &&
      row.previous_photo_tag &&
      row.previous_photo_url
        ? {
            id: row.previous_photo_id,
            tag: row.previous_photo_tag,
            photoUrl: row.previous_photo_url,
          }
        : null,
    newPhoto:
      row.new_photo_id && row.new_photo_tag && row.new_photo_url
        ? {
            id: row.new_photo_id,
            tag: row.new_photo_tag,
            photoUrl: row.new_photo_url,
          }
        : null,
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

interface DriverKardexRow {
  id: string;
  branch_id: string;
  event_date: Date;
  movement_type: DriverKardexType;
  reason: string;
  changed_field: string | null;
  previous_value: string | null;
  new_value: string | null;
  previous_document_id: string | null;
  previous_document_type: DriverDocumentType | null;
  previous_document_path: string | null;
  new_document_id: string | null;
  new_document_type: DriverDocumentType | null;
  new_document_path: string | null;
  mobile_unit_id: string | null;
  mobile_number: string | null;
  previous_mobile_number: string | null;
  incoming_driver_id: string | null;
  incoming_driver_first_name: string | null;
  incoming_driver_last_name: string | null;
  incoming_driver_ci_number: string | null;
  outgoing_driver_id: string | null;
  outgoing_driver_first_name: string | null;
  outgoing_driver_last_name: string | null;
  outgoing_driver_ci_number: string | null;
  recorded_by_user_id: string | null;
  recorded_by_first_name: string;
  recorded_by_last_name: string;
}

function mapDriverKardexRow(row: DriverKardexRow): DriverKardexRecord {
  return {
    id: row.id,
    branchId: row.branch_id,
    eventDate: new Date(row.event_date),
    movementType: row.movement_type,
    reason: row.reason,
    changedField: row.changed_field,
    previousValue: row.previous_value,
    newValue: row.new_value,
    previousDocument:
      row.previous_document_id &&
      row.previous_document_type &&
      row.previous_document_path
        ? {
            id: row.previous_document_id,
            documentType: row.previous_document_type,
            storagePath: row.previous_document_path,
          }
        : null,
    newDocument:
      row.new_document_id &&
      row.new_document_type &&
      row.new_document_path
        ? {
            id: row.new_document_id,
            documentType: row.new_document_type,
            storagePath: row.new_document_path,
          }
        : null,
    mobileUnitId: row.mobile_unit_id,
    mobileNumber: row.mobile_number,
    previousMobileNumber: row.previous_mobile_number,
    incomingDriver:
      row.incoming_driver_id &&
      row.incoming_driver_first_name !== null &&
      row.incoming_driver_last_name !== null
        ? {
            id: row.incoming_driver_id,
            firstName: row.incoming_driver_first_name,
            lastName: row.incoming_driver_last_name,
            ciNumber: row.incoming_driver_ci_number,
          }
        : null,
    outgoingDriver:
      row.outgoing_driver_id &&
      row.outgoing_driver_first_name !== null &&
      row.outgoing_driver_last_name !== null
        ? {
            id: row.outgoing_driver_id,
            firstName: row.outgoing_driver_first_name,
            lastName: row.outgoing_driver_last_name,
            ciNumber: row.outgoing_driver_ci_number,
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
      params.push(Math.min(filter.limit, 50_001));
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
        vk.changed_field,
        vk.previous_value,
        vk.new_value,
        vk.previous_photo_id,
        pph.tag AS previous_photo_tag,
        pph.photo_url AS previous_photo_url,
        vk.new_photo_id,
        nph.tag AS new_photo_tag,
        nph.photo_url AS new_photo_url,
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
        COALESCE(u.first_name, 'Worker') AS recorded_by_first_name,
        COALESCE(u.last_name, 'Automático') AS recorded_by_last_name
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
      LEFT JOIN ${this.db.table('vehicle_photos')} pph ON pph.id = vk.previous_photo_id
      LEFT JOIN ${this.db.table('vehicle_photos')} nph ON nph.id = vk.new_photo_id
      LEFT JOIN ${this.db.table('users')} u ON u.id = vk.recorded_by_user_id
      ${whereClause}
      ORDER BY vk.event_date DESC, vk.id DESC
      ${limitClause}
      `,
      params,
    );

    return res.rows.map(mapVehicleKardexRow);
  }

  async findDriverKardex(
    filter: DriverKardexFilter,
  ): Promise<DriverKardexRecord[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`dk.branch_id = $${params.length}`);
    }

    if (filter.driverId) {
      params.push(filter.driverId);
      const p = `$${params.length}`;
      conditions.push(
        `(dk.incoming_driver_id = ${p} OR dk.outgoing_driver_id = ${p})`,
      );
    }

    if (filter.mobileUnitId) {
      params.push(filter.mobileUnitId);
      conditions.push(`dk.mobile_unit_id = $${params.length}`);
    }

    if (filter.mobileNumber) {
      params.push(filter.mobileNumber);
      const p = `$${params.length}`;
      conditions.push(
        `(UPPER(TRIM(dk.mobile_number)) = UPPER(TRIM(${p})) OR UPPER(TRIM(COALESCE(dk.previous_mobile_number, ''))) = UPPER(TRIM(${p})))`,
      );
    }

    if (filter.movementType) {
      params.push(filter.movementType);
      conditions.push(`dk.movement_type = $${params.length}`);
    }

    if (filter.search) {
      params.push(`%${filter.search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(dk.mobile_number ILIKE ${p} OR COALESCE(dk.previous_mobile_number, '') ILIKE ${p} OR (iu.first_name || ' ' || iu.last_name) ILIKE ${p} OR COALESCE(idp.ci_number, '') ILIKE ${p} OR (ou.first_name || ' ' || ou.last_name) ILIKE ${p} OR COALESCE(odp.ci_number, '') ILIKE ${p})`,
      );
    }

    if (filter.fromDate) {
      params.push(filter.fromDate.toISOString());
      conditions.push(`dk.event_date >= $${params.length}::timestamptz`);
    }

    if (filter.toDate) {
      params.push(filter.toDate.toISOString());
      conditions.push(`dk.event_date <= $${params.length}::timestamptz`);
    }

    if (filter.cursor) {
      params.push(filter.cursor.eventDate.toISOString(), filter.cursor.id);
      const dateParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(dk.event_date, dk.id) < (${dateParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let limitClause = '';
    if (filter.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 50_001));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<DriverKardexRow>(
      `
      SELECT
        dk.id,
        dk.branch_id,
        dk.event_date,
        dk.movement_type,
        dk.reason,
        dk.changed_field,
        dk.previous_value,
        dk.new_value,
        dk.previous_document_id,
        pdd.document_type AS previous_document_type,
        pdd.storage_path AS previous_document_path,
        dk.new_document_id,
        ndd.document_type AS new_document_type,
        ndd.storage_path AS new_document_path,
        dk.mobile_unit_id,
        dk.mobile_number,
        dk.previous_mobile_number,
        dk.incoming_driver_id,
        iu.first_name AS incoming_driver_first_name,
        iu.last_name AS incoming_driver_last_name,
        idp.ci_number AS incoming_driver_ci_number,
        dk.outgoing_driver_id,
        ou.first_name AS outgoing_driver_first_name,
        ou.last_name AS outgoing_driver_last_name,
        odp.ci_number AS outgoing_driver_ci_number,
        dk.recorded_by_user_id,
        COALESCE(ru.first_name, 'Worker') AS recorded_by_first_name,
        COALESCE(ru.last_name, 'Automático') AS recorded_by_last_name
      FROM ${this.db.table('driver_kardex')} dk
      LEFT JOIN ${this.db.table('users')} iu ON iu.id = dk.incoming_driver_id
      LEFT JOIN ${this.db.table('driver_profiles')} idp ON idp.user_id = dk.incoming_driver_id
      LEFT JOIN ${this.db.table('users')} ou ON ou.id = dk.outgoing_driver_id
      LEFT JOIN ${this.db.table('driver_profiles')} odp ON odp.user_id = dk.outgoing_driver_id
      LEFT JOIN ${this.db.table('driver_documents')} pdd ON pdd.id = dk.previous_document_id
      LEFT JOIN ${this.db.table('driver_documents')} ndd ON ndd.id = dk.new_document_id
      LEFT JOIN ${this.db.table('users')} ru ON ru.id = dk.recorded_by_user_id
      ${whereClause}
      ORDER BY dk.event_date DESC, dk.id DESC
      ${limitClause}
      `,
      params,
    );

    return res.rows.map(mapDriverKardexRow);
  }
}
