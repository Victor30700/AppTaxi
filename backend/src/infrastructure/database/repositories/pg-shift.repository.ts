import { Inject, Injectable } from '@nestjs/common';
import {
  ShiftAssignment,
  ShiftTemplate,
} from '../../../domain/entities/shift.entity';
import { ShiftAssignmentMode } from '../../../domain/enums/shift.enum';
import {
  BulkUpsertShiftResult,
  CreateShiftTemplateInput,
  ShiftRepositoryPort,
  UpdateShiftAssignmentInput,
  UpdateShiftTemplateInput,
  UpsertShiftAssignmentInput,
} from '../../../domain/ports/shift-repository.port';
import { DatabaseService } from '../database.service';

interface ShiftTemplateRow {
  id: string;
  branch_id: string;
  code: string;
  name: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  assignment_mode: ShiftAssignmentMode;
  color: string;
  sort_order: number;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

interface ShiftAssignmentRow {
  id: string;
  branch_id: string;
  shift_template_id: string;
  template_code: string;
  template_name: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  assignment_mode: ShiftAssignmentMode;
  color: string;
  sort_order: number;
  shift_date: string;
  mobile_group_id: string | null;
  group_code: string | null;
  group_name: string | null;
  group_range_start: number | null;
  group_range_end: number | null;
  range_start: number | null;
  range_end: number | null;
  notes: string | null;
  created_by_user_id: string | null;
  created_at: Date;
  updated_at: Date;
}

function mapTemplateRow(row: ShiftTemplateRow): ShiftTemplate {
  return new ShiftTemplate({
    id: row.id,
    branchId: row.branch_id,
    code: row.code,
    name: row.name,
    startTime: row.start_time,
    endTime: row.end_time,
    crossesMidnight: row.crosses_midnight,
    assignmentMode: row.assignment_mode,
    color: row.color,
    sortOrder: row.sort_order,
    isActive: row.is_active,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

function mapAssignmentRow(row: ShiftAssignmentRow): ShiftAssignment {
  return new ShiftAssignment({
    id: row.id,
    branchId: row.branch_id,
    shiftTemplateId: row.shift_template_id,
    templateCode: row.template_code,
    templateName: row.template_name,
    startTime: row.start_time,
    endTime: row.end_time,
    crossesMidnight: row.crosses_midnight,
    assignmentMode: row.assignment_mode,
    color: row.color,
    sortOrder: row.sort_order,
    shiftDate: row.shift_date,
    mobileGroupId: row.mobile_group_id,
    groupCode: row.group_code,
    groupName: row.group_name,
    groupRangeStart: row.group_range_start,
    groupRangeEnd: row.group_range_end,
    rangeStart: row.range_start,
    rangeEnd: row.range_end,
    notes: row.notes,
    createdByUserId: row.created_by_user_id,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  });
}

@Injectable()
export class PgShiftRepository extends ShiftRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  private get templateSelectCols(): string {
    return `
      id,
      branch_id,
      code,
      name,
      TO_CHAR(start_time, 'HH24:MI') AS start_time,
      TO_CHAR(end_time, 'HH24:MI') AS end_time,
      crosses_midnight,
      assignment_mode,
      color,
      sort_order,
      is_active,
      created_at,
      updated_at
    `;
  }

  private get assignmentBaseSelect(): string {
    return `
      SELECT
        sa.id,
        sa.branch_id,
        sa.shift_template_id,
        st.code AS template_code,
        st.name AS template_name,
        TO_CHAR(st.start_time, 'HH24:MI') AS start_time,
        TO_CHAR(st.end_time, 'HH24:MI') AS end_time,
        st.crosses_midnight,
        st.assignment_mode,
        st.color,
        st.sort_order,
        TO_CHAR(sa.shift_date, 'YYYY-MM-DD') AS shift_date,
        sa.mobile_group_id,
        mg.code AS group_code,
        mg.name AS group_name,
        mg.range_start AS group_range_start,
        mg.range_end AS group_range_end,
        sa.range_start,
        sa.range_end,
        sa.notes,
        sa.created_by_user_id,
        sa.created_at,
        sa.updated_at
      FROM ${this.db.table('shift_assignments')} sa
      INNER JOIN ${this.db.table('shift_templates')} st ON st.id = sa.shift_template_id
      LEFT JOIN ${this.db.table('mobile_groups')} mg ON mg.id = sa.mobile_group_id
    `;
  }

  async ensureDefaultTemplates(branchId: string): Promise<ShiftTemplate[]> {
    const existing = await this.findTemplatesByBranch(branchId);
    if (existing.length > 0) {
      return existing;
    }

    await this.db.query(
      `
      INSERT INTO ${this.db.table('shift_templates')} (
        branch_id, code, name, start_time, end_time, crosses_midnight, assignment_mode, color, sort_order
      )
      VALUES
        ($1, 'DAY', 'Mañana', '06:00'::time, '12:00'::time, FALSE, 'GROUP'::"${this.db.getSchema()}".shift_assignment_mode, '#3B82F6', 1),
        ($1, 'AFTERNOON', 'Tarde', '12:00'::time, '18:00'::time, FALSE, 'GROUP'::"${this.db.getSchema()}".shift_assignment_mode, '#F59E0B', 2),
        ($1, 'NIGHT', 'Noche', '21:00'::time, '06:00'::time, TRUE, 'MOBILE_RANGE'::"${this.db.getSchema()}".shift_assignment_mode, '#6B7280', 3)
      ON CONFLICT DO NOTHING
      `,
      [branchId],
    );

    return this.findTemplatesByBranch(branchId);
  }

  async findTemplatesByBranch(
    branchId: string,
    onlyActive?: boolean,
  ): Promise<ShiftTemplate[]> {
    const params: unknown[] = [branchId];
    let activeClause = '';
    if (onlyActive) {
      activeClause = 'AND is_active = TRUE';
    }

    const res = await this.db.query<ShiftTemplateRow>(
      `
      SELECT ${this.templateSelectCols}
      FROM ${this.db.table('shift_templates')}
      WHERE branch_id = $1 ${activeClause}
      ORDER BY sort_order ASC, created_at ASC
      `,
      params,
    );
    return res.rows.map(mapTemplateRow);
  }

  async findTemplateById(id: string): Promise<ShiftTemplate | null> {
    const res = await this.db.query<ShiftTemplateRow>(
      `
      SELECT ${this.templateSelectCols}
      FROM ${this.db.table('shift_templates')}
      WHERE id = $1
      LIMIT 1
      `,
      [id],
    );
    return res.rows[0] ? mapTemplateRow(res.rows[0]) : null;
  }

  async findTemplateByBranchAndCode(
    branchId: string,
    code: string,
  ): Promise<ShiftTemplate | null> {
    const res = await this.db.query<ShiftTemplateRow>(
      `
      SELECT ${this.templateSelectCols}
      FROM ${this.db.table('shift_templates')}
      WHERE branch_id = $1 AND UPPER(TRIM(code)) = UPPER(TRIM($2))
      LIMIT 1
      `,
      [branchId, code],
    );
    return res.rows[0] ? mapTemplateRow(res.rows[0]) : null;
  }

  async createTemplate(
    input: CreateShiftTemplateInput,
  ): Promise<ShiftTemplate> {
    const res = await this.db.query<ShiftTemplateRow>(
      `
      INSERT INTO ${this.db.table('shift_templates')} (
        branch_id, code, name, start_time, end_time, crosses_midnight, assignment_mode, color, sort_order
      )
      VALUES ($1, $2, $3, $4::time, $5::time, $6, $7::"${this.db.getSchema()}".shift_assignment_mode, $8, $9)
      RETURNING ${this.templateSelectCols}
      `,
      [
        input.branchId,
        input.code,
        input.name,
        input.startTime,
        input.endTime,
        input.crossesMidnight,
        input.assignmentMode,
        input.color,
        input.sortOrder,
      ],
    );
    return mapTemplateRow(res.rows[0]);
  }

  async updateTemplate(
    id: string,
    input: UpdateShiftTemplateInput,
  ): Promise<ShiftTemplate | null> {
    const existing = await this.findTemplateById(id);
    if (!existing) {
      return null;
    }

    const res = await this.db.query<ShiftTemplateRow>(
      `
      UPDATE ${this.db.table('shift_templates')}
      SET
        name = $2,
        start_time = $3::time,
        end_time = $4::time,
        crosses_midnight = $5,
        assignment_mode = $6::"${this.db.getSchema()}".shift_assignment_mode,
        color = $7,
        sort_order = $8,
        is_active = $9,
        updated_at = NOW()
      WHERE id = $1
      RETURNING ${this.templateSelectCols}
      `,
      [
        id,
        input.name ?? existing.name,
        input.startTime ?? existing.startTime,
        input.endTime ?? existing.endTime,
        input.crossesMidnight ?? existing.crossesMidnight,
        input.assignmentMode ?? existing.assignmentMode,
        input.color ?? existing.color,
        input.sortOrder ?? existing.sortOrder,
        input.isActive ?? existing.isActive,
      ],
    );
    return res.rows[0] ? mapTemplateRow(res.rows[0]) : null;
  }

  async findAssignmentsByDateRange(
    branchId: string,
    fromDate: string,
    toDate: string,
  ): Promise<ShiftAssignment[]> {
    const res = await this.db.query<ShiftAssignmentRow>(
      `
      ${this.assignmentBaseSelect}
      WHERE sa.branch_id = $1
        AND sa.shift_date >= $2::date
        AND sa.shift_date <= $3::date
      ORDER BY sa.shift_date ASC, st.sort_order ASC, sa.created_at ASC
      `,
      [branchId, fromDate, toDate],
    );
    return res.rows.map(mapAssignmentRow);
  }

  async findAssignmentById(id: string): Promise<ShiftAssignment | null> {
    const res = await this.db.query<ShiftAssignmentRow>(
      `
      ${this.assignmentBaseSelect}
      WHERE sa.id = $1
      LIMIT 1
      `,
      [id],
    );
    return res.rows[0] ? mapAssignmentRow(res.rows[0]) : null;
  }

  async findAssignmentBySlot(
    branchId: string,
    shiftTemplateId: string,
    shiftDate: string,
  ): Promise<ShiftAssignment | null> {
    const res = await this.db.query<ShiftAssignmentRow>(
      `
      ${this.assignmentBaseSelect}
      WHERE sa.branch_id = $1
        AND sa.shift_template_id = $2
        AND sa.shift_date = $3::date
      LIMIT 1
      `,
      [branchId, shiftTemplateId, shiftDate],
    );
    return res.rows[0] ? mapAssignmentRow(res.rows[0]) : null;
  }

  async upsertAssignment(
    input: UpsertShiftAssignmentInput,
  ): Promise<ShiftAssignment> {
    const res = await this.db.query<{ id: string }>(
      `
      INSERT INTO ${this.db.table('shift_assignments')} (
        branch_id, shift_template_id, shift_date, mobile_group_id, range_start, range_end, notes, created_by_user_id
      )
      VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8)
      ON CONFLICT (branch_id, shift_template_id, shift_date)
      DO UPDATE SET
        mobile_group_id = EXCLUDED.mobile_group_id,
        range_start = EXCLUDED.range_start,
        range_end = EXCLUDED.range_end,
        notes = EXCLUDED.notes,
        updated_at = NOW()
      RETURNING id
      `,
      [
        input.branchId,
        input.shiftTemplateId,
        input.shiftDate,
        input.mobileGroupId,
        input.rangeStart,
        input.rangeEnd,
        input.notes,
        input.createdByUserId,
      ],
    );

    const created = await this.findAssignmentById(res.rows[0].id);
    if (!created) {
      throw new Error('No se pudo cargar la asignación de turno guardada.');
    }
    return created;
  }

  async bulkUpsertAssignments(
    items: UpsertShiftAssignmentInput[],
    overwrite: boolean,
  ): Promise<BulkUpsertShiftResult> {
    if (items.length === 0) {
      return { created: 0, updated: 0, skipped: 0 };
    }

    const client = await this.db.getClient();
    let created = 0;
    let updated = 0;
    let skipped = 0;

    try {
      await client.query('BEGIN');

      for (const item of items) {
        if (overwrite) {
          const res = await client.query<{ inserted: boolean }>(
            `
            INSERT INTO ${this.db.table('shift_assignments')} (
              branch_id, shift_template_id, shift_date, mobile_group_id, range_start, range_end, notes, created_by_user_id
            )
            VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8)
            ON CONFLICT (branch_id, shift_template_id, shift_date)
            DO UPDATE SET
              mobile_group_id = EXCLUDED.mobile_group_id,
              range_start = EXCLUDED.range_start,
              range_end = EXCLUDED.range_end,
              notes = EXCLUDED.notes,
              updated_at = NOW()
            RETURNING (xmax = 0) AS inserted
            `,
            [
              item.branchId,
              item.shiftTemplateId,
              item.shiftDate,
              item.mobileGroupId,
              item.rangeStart,
              item.rangeEnd,
              item.notes,
              item.createdByUserId,
            ],
          );
          if (res.rows[0]?.inserted) {
            created += 1;
          } else {
            updated += 1;
          }
        } else {
          const res = await client.query<{ id: string }>(
            `
            INSERT INTO ${this.db.table('shift_assignments')} (
              branch_id, shift_template_id, shift_date, mobile_group_id, range_start, range_end, notes, created_by_user_id
            )
            VALUES ($1, $2, $3::date, $4, $5, $6, $7, $8)
            ON CONFLICT (branch_id, shift_template_id, shift_date) DO NOTHING
            RETURNING id
            `,
            [
              item.branchId,
              item.shiftTemplateId,
              item.shiftDate,
              item.mobileGroupId,
              item.rangeStart,
              item.rangeEnd,
              item.notes,
              item.createdByUserId,
            ],
          );
          if (res.rows.length > 0) {
            created += 1;
          } else {
            skipped += 1;
          }
        }
      }

      await client.query('COMMIT');
      return { created, updated, skipped };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async updateAssignment(
    id: string,
    input: UpdateShiftAssignmentInput,
  ): Promise<ShiftAssignment | null> {
    const existing = await this.findAssignmentById(id);
    if (!existing) {
      return null;
    }

    await this.db.query(
      `
      UPDATE ${this.db.table('shift_assignments')}
      SET
        shift_date = $2::date,
        mobile_group_id = $3,
        range_start = $4,
        range_end = $5,
        notes = $6,
        updated_at = NOW()
      WHERE id = $1
      `,
      [
        id,
        input.shiftDate ?? existing.shiftDate,
        input.mobileGroupId !== undefined
          ? input.mobileGroupId
          : existing.mobileGroupId,
        input.rangeStart !== undefined ? input.rangeStart : existing.rangeStart,
        input.rangeEnd !== undefined ? input.rangeEnd : existing.rangeEnd,
        input.notes !== undefined ? input.notes : existing.notes,
      ],
    );

    return this.findAssignmentById(id);
  }

  async deleteAssignment(id: string): Promise<boolean> {
    const res = await this.db.query(
      `DELETE FROM ${this.db.table('shift_assignments')} WHERE id = $1`,
      [id],
    );
    return (res.rowCount ?? 0) > 0;
  }
}
