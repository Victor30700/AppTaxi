import { Inject, Injectable } from '@nestjs/common';
import { Partner } from '../../../domain/entities/partner.entity';
import { PartnerAffiliateType } from '../../../domain/enums/fleet.enum';
import {
  CreatePartnerInput,
  PartnerFilter,
  PartnerRepositoryPort,
  UpdatePartnerInput,
} from '../../../domain/ports/partner-repository.port';
import { DatabaseService } from '../database.service';

interface PartnerRow {
  id: string;
  branch_id: string;
  first_name: string;
  last_name: string;
  phone: string;
  entry_date: Date;
  affiliate_type: PartnerAffiliateType;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

function mapPartnerRow(row: PartnerRow): Partner {
  return new Partner({
    id: row.id,
    branchId: row.branch_id,
    firstName: row.first_name,
    lastName: row.last_name,
    phone: row.phone,
    entryDate: new Date(row.entry_date),
    affiliateType: row.affiliate_type,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

@Injectable()
export class PgPartnerRepository extends PartnerRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  async findById(id: string): Promise<Partner | null> {
    const res = await this.db.query<PartnerRow>(
      `SELECT * FROM ${this.db.table('partners')} WHERE id = $1 LIMIT 1`,
      [id],
    );
    return res.rows[0] ? mapPartnerRow(res.rows[0]) : null;
  }

  async findByBranchAndPhone(
    branchId: string,
    phone: string,
  ): Promise<Partner | null> {
    const res = await this.db.query<PartnerRow>(
      `SELECT * FROM ${this.db.table('partners')} WHERE branch_id = $1 AND phone = $2 LIMIT 1`,
      [branchId, phone],
    );
    return res.rows[0] ? mapPartnerRow(res.rows[0]) : null;
  }

  async findAll(filter: PartnerFilter): Promise<Partner[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.branchId) {
      params.push(filter.branchId);
      conditions.push(`branch_id = $${params.length}`);
    }
    if (filter.affiliateType) {
      params.push(filter.affiliateType);
      conditions.push(`affiliate_type = $${params.length}`);
    }
    if (filter.isActive !== undefined) {
      params.push(filter.isActive);
      conditions.push(`is_active = $${params.length}`);
    }
    if (filter.search) {
      params.push(`%${filter.search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(first_name ILIKE ${p} OR last_name ILIKE ${p} OR (first_name || ' ' || last_name) ILIKE ${p} OR phone ILIKE ${p})`,
      );
    }
    if (filter.cursor) {
      params.push(filter.cursor.createdAt.toISOString(), filter.cursor.id);
      const createdAtParam = `$${params.length - 1}`;
      const idParam = `$${params.length}`;
      conditions.push(
        `(created_at, id) < (${createdAtParam}::timestamptz, ${idParam}::uuid)`,
      );
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let limitClause = '';
    if (filter.limit && filter.limit > 0) {
      params.push(Math.min(filter.limit, 101));
      limitClause = `LIMIT $${params.length}`;
    }

    const res = await this.db.query<PartnerRow>(
      `SELECT * FROM ${this.db.table('partners')} ${whereClause} ORDER BY created_at DESC, id DESC ${limitClause}`,
      params,
    );
    return res.rows.map(mapPartnerRow);
  }

  async create(input: CreatePartnerInput): Promise<Partner> {
    const res = await this.db.query<PartnerRow>(
      `
      INSERT INTO ${this.db.table('partners')} (
        branch_id, first_name, last_name, phone, entry_date, affiliate_type
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
      `,
      [
        input.branchId,
        input.firstName,
        input.lastName,
        input.phone,
        input.entryDate.toISOString().slice(0, 10),
        input.affiliateType,
      ],
    );
    return mapPartnerRow(res.rows[0]);
  }

  async update(id: string, input: UpdatePartnerInput): Promise<Partner> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.firstName !== undefined) {
      params.push(input.firstName);
      sets.push(`first_name = $${params.length}`);
    }
    if (input.lastName !== undefined) {
      params.push(input.lastName);
      sets.push(`last_name = $${params.length}`);
    }
    if (input.phone !== undefined) {
      params.push(input.phone);
      sets.push(`phone = $${params.length}`);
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

    if (sets.length === 0) {
      const current = await this.findById(id);
      if (!current) throw new Error(`Socio ${id} no encontrado.`);
      return current;
    }

    params.push(id);
    const res = await this.db.query<PartnerRow>(
      `
      UPDATE ${this.db.table('partners')}
      SET ${sets.join(', ')}
      WHERE id = $${params.length}
      RETURNING *
      `,
      params,
    );
    return mapPartnerRow(res.rows[0]);
  }
}
