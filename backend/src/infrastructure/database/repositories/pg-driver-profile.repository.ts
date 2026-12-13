import { Inject, Injectable } from '@nestjs/common';
import { DriverProfile } from '../../../domain/entities/driver-profile.entity';
import {
  DriverDocumentType,
  DriverKardexType,
} from '../../../domain/enums/kardex.enum';
import {
  AffiliateType,
  ExpedidoCode,
  UserRole,
  UserStatus,
  VerificationStatus,
} from '../../../domain/enums/user-role.enum';
import {
  CreateDriverProfileInput,
  DriverCurrentDocuments,
  DriverFilter,
  DriverProfileRepositoryPort,
  DriverWithUser,
  UpdateDriverProfileInput,
  UpsertDriverDocumentOptions,
} from '../../../domain/ports/driver-profile-repository.port';
import { CreateDriverKardexEntryInput } from '../../../domain/ports/kardex-repository.port';
import { DatabaseService } from '../database.service';
import { mapUserRow } from './pg-user.repository';

interface DriverProfileRow {
  user_id: string;
  branch_id: string;
  birth_date: Date | string;
  ci_number: string;
  ci_complement: string | null;
  ci_issued_dept: ExpedidoCode;
  address: string;
  ci_front_path: string | null;
  ci_back_path: string | null;
  ci_expires_at: Date | string | null;
  affiliate_type: AffiliateType;
  verification_status: VerificationStatus;
  verification_notes: string | null;
  is_available: boolean;
  daily_quota_paid_until: Date | null;
  rating_avg: string | number;
  total_trips: number;
  created_at: Date;
  updated_at: Date;
}

interface JoinedDriverRow extends DriverProfileRow {
  u_id: string;
  u_role: UserRole;
  u_branch_id: string | null;
  u_first_name: string;
  u_last_name: string;
  u_email: string | null;
  u_phone: string;
  u_avatar_url: string | null;
  u_status: UserStatus;
  u_must_change_password: boolean;
  u_last_login_at: Date | null;
  u_created_at: Date;
  u_updated_at: Date;
}

function mapDriverProfileRow(row: DriverProfileRow): DriverProfile {
  return new DriverProfile({
    userId: row.user_id,
    branchId: row.branch_id,
    birthDate: new Date(row.birth_date),
    ciNumber: row.ci_number,
    ciComplement: row.ci_complement,
    ciIssuedDept: row.ci_issued_dept,
    address: row.address,
    ciFrontPath: row.ci_front_path,
    ciBackPath: row.ci_back_path,
    ciExpiresAt: row.ci_expires_at ? new Date(row.ci_expires_at) : null,
    affiliateType: row.affiliate_type,
    verificationStatus: row.verification_status,
    verificationNotes: row.verification_notes,
    isAvailable: row.is_available,
    dailyQuotaPaidUntil: row.daily_quota_paid_until
      ? new Date(row.daily_quota_paid_until)
      : null,
    ratingAvg: Number(row.rating_avg),
    totalTrips: Number(row.total_trips),
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

function mapJoinedDriverRow(row: JoinedDriverRow): DriverWithUser {
  return {
    user: mapUserRow({
      id: row.u_id,
      role: row.u_role,
      branch_id: row.u_branch_id,
      first_name: row.u_first_name,
      last_name: row.u_last_name,
      email: row.u_email,
      phone: row.u_phone,
      avatar_url: row.u_avatar_url,
      status: row.u_status,
      must_change_password: row.u_must_change_password,
      last_login_at: row.u_last_login_at,
      created_at: row.u_created_at,
      updated_at: row.u_updated_at,
    }),
    profile: mapDriverProfileRow(row),
  };
}

@Injectable()
export class PgDriverProfileRepository extends DriverProfileRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private baseSelectSql(): string {
    return `
      SELECT
        dp.*,
        u.id AS u_id,
        u.role AS u_role,
        u.branch_id AS u_branch_id,
        u.first_name AS u_first_name,
        u.last_name AS u_last_name,
        u.email AS u_email,
        u.phone AS u_phone,
        u.avatar_url AS u_avatar_url,
        u.status AS u_status,
        u.must_change_password AS u_must_change_password,
        u.last_login_at AS u_last_login_at,
        u.created_at AS u_created_at,
        u.updated_at AS u_updated_at
      FROM ${this.db.table('driver_profiles')} dp
      INNER JOIN ${this.db.table('users')} u ON u.id = dp.user_id
    `;
  }

  async findByUserId(userId: string): Promise<DriverWithUser | null> {
    const res = await this.db.query<JoinedDriverRow>(
      `${this.baseSelectSql()} WHERE dp.user_id = $1 LIMIT 1`,
      [userId],
    );
    return res.rows[0] ? mapJoinedDriverRow(res.rows[0]) : null;
  }

  async findWithUserByCiNumber(
    ciNumber: string,
    ciComplement?: string | null,
  ): Promise<DriverWithUser | null> {
    const cleanedCi = ciNumber.trim();
    const cleanedComplement = ciComplement?.trim().toUpperCase();
    const params: unknown[] = [cleanedCi];
    let complementClause = '';
    if (cleanedComplement) {
      params.push(cleanedComplement);
      complementClause = `AND UPPER(COALESCE(dp.ci_complement, '')) = $${params.length}`;
    }

    const res = await this.db.query<JoinedDriverRow>(
      `
      ${this.baseSelectSql()}
      WHERE dp.ci_number = $1
        ${complementClause}
      ORDER BY dp.created_at DESC
      LIMIT 1
      `,
      params,
    );
    return res.rows[0] ? mapJoinedDriverRow(res.rows[0]) : null;
  }

  async findByCi(
    ciNumber: string,
    ciComplement: string | null,
    ciIssuedDept: ExpedidoCode,
  ): Promise<DriverProfile | null> {
    const res = await this.db.query<DriverProfileRow>(
      `
      SELECT * FROM ${this.db.table('driver_profiles')}
      WHERE ci_number = $1
        AND COALESCE(ci_complement, '') = $2
        AND ci_issued_dept = $3
      LIMIT 1
      `,
      [ciNumber, ciComplement ?? '', ciIssuedDept],
    );
    return res.rows[0] ? mapDriverProfileRow(res.rows[0]) : null;
  }

  async findAll(filter?: DriverFilter): Promise<DriverWithUser[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter?.branchId) {
      params.push(filter.branchId);
      conditions.push(`dp.branch_id = $${params.length}`);
    }
    if (filter?.verificationStatus) {
      params.push(filter.verificationStatus);
      conditions.push(`dp.verification_status = $${params.length}`);
    }
    if (filter?.onlyAvailable) {
      conditions.push(`u.status = 'ACTIVE'`);
      conditions.push(
        `NOT EXISTS (SELECT 1 FROM ${this.db.table('mobile_units')} mu WHERE mu.driver_id = dp.user_id AND mu.is_active = TRUE)`,
      );
    }
    if (filter?.search) {
      params.push(`%${filter.search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(u.first_name ILIKE ${p} OR u.last_name ILIKE ${p} OR (u.first_name || ' ' || u.last_name) ILIKE ${p} OR dp.ci_number ILIKE ${p} OR u.phone ILIKE ${p})`,
      );
    }
    if (filter?.cursor) {
      params.push(filter.cursor.createdAt.toISOString(), filter.cursor.id);
      const createdAtParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(dp.created_at, dp.user_id) < (${createdAtParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let limitClause = '';
    if (filter?.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 101));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<JoinedDriverRow>(
      `${this.baseSelectSql()} ${whereClause} ORDER BY dp.created_at DESC, dp.user_id DESC ${limitClause}`,
      params,
    );
    return res.rows.map(mapJoinedDriverRow);
  }

  async create(input: CreateDriverProfileInput): Promise<DriverProfile> {
    const res = await this.db.query<DriverProfileRow>(
      `
      INSERT INTO ${this.db.table('driver_profiles')} (
        user_id, branch_id, birth_date, ci_number, ci_complement, ci_issued_dept,
        address, ci_front_path, ci_back_path, affiliate_type
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
      `,
      [
        input.userId,
        input.branchId,
        input.birthDate.toISOString().slice(0, 10),
        input.ciNumber,
        input.ciComplement,
        input.ciIssuedDept,
        input.address,
        input.ciFrontPath ?? null,
        input.ciBackPath ?? null,
        input.affiliateType ?? AffiliateType.SOCIO_TITULAR,
      ],
    );
    return mapDriverProfileRow(res.rows[0]);
  }

  async findCurrentDocuments(userId: string): Promise<DriverCurrentDocuments> {
    const res = await this.db.query<{
      id: string;
      document_type: DriverDocumentType;
      storage_path: string;
    }>(
      `
      SELECT id, document_type, storage_path
      FROM ${this.db.table('driver_documents')}
      WHERE driver_user_id = $1 AND is_current = TRUE
      `,
      [userId],
    );

    let ciFront: DriverCurrentDocuments['ciFront'] = null;
    let ciBack: DriverCurrentDocuments['ciBack'] = null;
    for (const row of res.rows) {
      if (row.document_type === DriverDocumentType.CI_FRONT) {
        ciFront = {
          id: row.id,
          documentType: row.document_type,
          storagePath: row.storage_path,
        };
      } else if (row.document_type === DriverDocumentType.CI_BACK) {
        ciBack = {
          id: row.id,
          documentType: row.document_type,
          storagePath: row.storage_path,
        };
      }
    }
    return { ciFront, ciBack };
  }

  async update(
    userId: string,
    input: UpdateDriverProfileInput,
  ): Promise<DriverProfile> {
    const client = await this.db.getClient();
    let updatedRow: DriverProfileRow | undefined;
    try {
      await client.query('BEGIN');

      const sets: string[] = [];
      const params: unknown[] = [];

      if (input.branchId !== undefined) {
        params.push(input.branchId);
        sets.push(`branch_id = $${params.length}`);
      }
      if (input.birthDate !== undefined) {
        params.push(input.birthDate.toISOString().slice(0, 10));
        sets.push(`birth_date = $${params.length}`);
      }
      if (input.ciNumber !== undefined) {
        params.push(input.ciNumber);
        sets.push(`ci_number = $${params.length}`);
      }
      if (input.ciComplement !== undefined) {
        params.push(input.ciComplement);
        sets.push(`ci_complement = $${params.length}`);
      }
      if (input.ciIssuedDept !== undefined) {
        params.push(input.ciIssuedDept);
        sets.push(`ci_issued_dept = $${params.length}`);
      }
      if (input.address !== undefined) {
        params.push(input.address);
        sets.push(`address = $${params.length}`);
      }
      if (input.ciFrontPath !== undefined) {
        params.push(input.ciFrontPath);
        sets.push(`ci_front_path = $${params.length}`);
      }
      if (input.ciBackPath !== undefined) {
        params.push(input.ciBackPath);
        sets.push(`ci_back_path = $${params.length}`);
      }
      if (input.affiliateType !== undefined) {
        params.push(input.affiliateType);
        sets.push(`affiliate_type = $${params.length}`);
      }
      if (input.verificationStatus !== undefined) {
        params.push(input.verificationStatus);
        sets.push(`verification_status = $${params.length}`);
      }
      if (input.verificationNotes !== undefined) {
        params.push(input.verificationNotes);
        sets.push(`verification_notes = $${params.length}`);
      }

      if (sets.length > 0) {
        params.push(userId);
        const res = await client.query<DriverProfileRow>(
          `
          UPDATE ${this.db.table('driver_profiles')}
          SET ${sets.join(', ')}
          WHERE user_id = $${params.length}
          RETURNING *
          `,
          params,
        );
        updatedRow = res.rows[0];
      }

      if (input.archiveCurrentCiDocuments) {
        await client.query(
          `
          UPDATE ${this.db.table('driver_documents')}
          SET is_current = FALSE, archived_at = NOW()
          WHERE driver_user_id = $1 AND is_current = TRUE
          `,
          [userId],
        );
      }

      for (const entry of input.driverKardexEntries ?? []) {
        await client.query(
          `
          INSERT INTO ${this.db.table('driver_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, incoming_driver_id, outgoing_driver_id,
            reason, changed_field, previous_value, new_value,
            previous_document_id, new_document_id, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          `,
          [
            entry.branchId,
            entry.mobileUnitId ?? null,
            entry.mobileNumber ?? null,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.incomingDriverId ?? null,
            entry.outgoingDriverId ?? null,
            entry.reason,
            entry.changedField ?? null,
            entry.previousValue ?? null,
            entry.newValue ?? null,
            entry.previousDocumentId ?? null,
            entry.newDocumentId ?? null,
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

    if (updatedRow) {
      return mapDriverProfileRow(updatedRow);
    }

    const found = await this.findByUserId(userId);
    if (!found) {
      throw new Error(`Perfil de conductor ${userId} no encontrado.`);
    }
    return found.profile;
  }

  async findPendingCiVerifications(limit: number): Promise<DriverWithUser[]> {
    const safeLimit = Math.max(1, Math.min(limit, 50));
    const res = await this.db.query<JoinedDriverRow>(
      `
      ${this.baseSelectSql()}
      WHERE dp.verification_status = 'PENDING'
        AND dp.ci_front_path IS NOT NULL
        AND dp.ci_back_path IS NOT NULL
      ORDER BY dp.updated_at ASC, dp.user_id ASC
      LIMIT $1
      `,
      [safeLimit],
    );
    return res.rows.map(mapJoinedDriverRow);
  }

  async updateVerification(
    userId: string,
    status: VerificationStatus,
    notes: string | null,
    kardexEntries: CreateDriverKardexEntryInput[] = [],
    ciExpiresAt?: Date | null,
  ): Promise<DriverProfile> {
    const client = await this.db.getClient();
    let updatedRow: DriverProfileRow;
    try {
      await client.query('BEGIN');

      const updateFields = [
        'verification_status = $1',
        'verification_notes = $2',
      ];
      const updateParams: unknown[] = [status, notes];
      if (ciExpiresAt !== undefined) {
        updateParams.push(
          ciExpiresAt ? ciExpiresAt.toISOString().slice(0, 10) : null,
        );
        updateFields.push(`ci_expires_at = $${updateParams.length}`);
      }
      updateParams.push(userId);

      const res = await client.query<DriverProfileRow>(
        `
        UPDATE ${this.db.table('driver_profiles')}
        SET ${updateFields.join(', ')}
        WHERE user_id = $${updateParams.length}
        RETURNING *
        `,
        updateParams,
      );
      updatedRow = res.rows[0];

      for (const entry of kardexEntries) {
        await client.query(
          `
          INSERT INTO ${this.db.table('driver_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, incoming_driver_id, outgoing_driver_id,
            reason, changed_field, previous_value, new_value,
            previous_document_id, new_document_id, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          `,
          [
            entry.branchId,
            entry.mobileUnitId ?? null,
            entry.mobileNumber ?? null,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.incomingDriverId ?? null,
            entry.outgoingDriverId ?? null,
            entry.reason,
            entry.changedField ?? null,
            entry.previousValue ?? null,
            entry.newValue ?? null,
            entry.previousDocumentId ?? null,
            entry.newDocumentId ?? null,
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

    return mapDriverProfileRow(updatedRow);
  }

  async upsertCiDocument(
    userId: string,
    documentType: DriverDocumentType,
    storagePath: string,
    options: UpsertDriverDocumentOptions = {},
  ): Promise<{ profile: DriverProfile; documentId: string }> {
    const client = await this.db.getClient();
    let updatedRow: DriverProfileRow;
    let newDocumentId: string;
    try {
      await client.query('BEGIN');

      await client.query(
        `
        UPDATE ${this.db.table('driver_documents')}
        SET is_current = FALSE, archived_at = NOW()
        WHERE driver_user_id = $1 AND document_type = $2 AND is_current = TRUE
        `,
        [userId, documentType],
      );

      const insertedDoc = await client.query<{ id: string }>(
        `
        INSERT INTO ${this.db.table('driver_documents')} (
          driver_user_id, document_type, storage_path, is_current
        )
        VALUES ($1, $2, $3, TRUE)
        RETURNING id
        `,
        [userId, documentType, storagePath],
      );
      newDocumentId = insertedDoc.rows[0].id;

      const pathColumn =
        documentType === DriverDocumentType.CI_FRONT
          ? 'ci_front_path'
          : 'ci_back_path';

      const resetSql = options.resetVerification
        ? `, verification_status = 'PENDING', verification_notes = NULL`
        : '';

      const res = await client.query<DriverProfileRow>(
        `
        UPDATE ${this.db.table('driver_profiles')}
        SET ${pathColumn} = $1${resetSql}
        WHERE user_id = $2
        RETURNING *
        `,
        [storagePath, userId],
      );
      updatedRow = res.rows[0];

      for (const entry of options.kardexEntries ?? []) {
        const resolvedNewDocId =
          entry.movementType === DriverKardexType.DOCUMENT_UPDATE
            ? newDocumentId
            : (entry.newDocumentId ?? null);

        await client.query(
          `
          INSERT INTO ${this.db.table('driver_kardex')} (
            branch_id, mobile_unit_id, mobile_number, previous_mobile_number,
            movement_type, incoming_driver_id, outgoing_driver_id,
            reason, changed_field, previous_value, new_value,
            previous_document_id, new_document_id, recorded_by_user_id
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
          `,
          [
            entry.branchId,
            entry.mobileUnitId ?? null,
            entry.mobileNumber ?? null,
            entry.previousMobileNumber ?? null,
            entry.movementType,
            entry.incomingDriverId ?? null,
            entry.outgoingDriverId ?? null,
            entry.reason,
            entry.changedField ?? null,
            entry.previousValue ?? null,
            entry.newValue ?? null,
            entry.previousDocumentId ?? null,
            resolvedNewDocId,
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

    return {
      profile: mapDriverProfileRow(updatedRow),
      documentId: newDocumentId,
    };
  }
}
