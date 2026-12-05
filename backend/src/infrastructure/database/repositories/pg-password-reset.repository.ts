import { Inject, Injectable } from '@nestjs/common';
import {
  CreatePasswordResetCodeInput,
  PasswordResetCodeRecord,
  PasswordResetRepositoryPort,
} from '../../../domain/ports/password-reset-repository.port';
import { DatabaseService } from '../database.service';

interface PasswordResetCodeRow {
  id: string;
  user_id: string;
  code_hash: string;
  attempts: number;
  max_attempts: number;
  expires_at: Date;
  used_at: Date | null;
  created_at: Date;
}

function mapRow(row: PasswordResetCodeRow): PasswordResetCodeRecord {
  return {
    id: row.id,
    userId: row.user_id,
    codeHash: row.code_hash,
    attempts: Number(row.attempts),
    maxAttempts: Number(row.max_attempts),
    expiresAt: new Date(row.expires_at),
    usedAt: row.used_at ? new Date(row.used_at) : null,
    createdAt: new Date(row.created_at),
  };
}

@Injectable()
export class PgPasswordResetRepository extends PasswordResetRepositoryPort {
  constructor(@Inject(DatabaseService) private readonly db: DatabaseService) {
    super();
  }

  async invalidateActiveByUserId(userId: string): Promise<void> {
    await this.db.query(
      `
      UPDATE ${this.db.table('password_reset_codes')}
      SET used_at = NOW()
      WHERE user_id = $1 AND used_at IS NULL
      `,
      [userId],
    );
  }

  async create(
    input: CreatePasswordResetCodeInput,
  ): Promise<PasswordResetCodeRecord> {
    const res = await this.db.query<PasswordResetCodeRow>(
      `
      INSERT INTO ${this.db.table('password_reset_codes')} (
        user_id, code_hash, max_attempts, expires_at
      )
      VALUES ($1, $2, $3, $4)
      RETURNING *
      `,
      [
        input.userId,
        input.codeHash,
        input.maxAttempts ?? 5,
        input.expiresAt.toISOString(),
      ],
    );
    return mapRow(res.rows[0]);
  }

  async findLatestActiveByUserId(
    userId: string,
  ): Promise<PasswordResetCodeRecord | null> {
    const res = await this.db.query<PasswordResetCodeRow>(
      `
      SELECT *
      FROM ${this.db.table('password_reset_codes')}
      WHERE user_id = $1 AND used_at IS NULL
      ORDER BY created_at DESC
      LIMIT 1
      `,
      [userId],
    );
    return res.rows[0] ? mapRow(res.rows[0]) : null;
  }

  async incrementAttempts(id: string): Promise<number> {
    const res = await this.db.query<{ attempts: number }>(
      `
      UPDATE ${this.db.table('password_reset_codes')}
      SET attempts = attempts + 1
      WHERE id = $1
      RETURNING attempts
      `,
      [id],
    );
    return res.rows[0] ? Number(res.rows[0].attempts) : 0;
  }

  async markUsed(id: string): Promise<void> {
    await this.db.query(
      `
      UPDATE ${this.db.table('password_reset_codes')}
      SET used_at = NOW()
      WHERE id = $1
      `,
      [id],
    );
  }
}
