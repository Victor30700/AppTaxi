export interface PasswordResetCodeRecord {
  id: string;
  userId: string;
  codeHash: string;
  attempts: number;
  maxAttempts: number;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export interface CreatePasswordResetCodeInput {
  userId: string;
  codeHash: string;
  expiresAt: Date;
  maxAttempts?: number;
}

export abstract class PasswordResetRepositoryPort {
  abstract invalidateActiveByUserId(userId: string): Promise<void>;

  abstract create(
    input: CreatePasswordResetCodeInput,
  ): Promise<PasswordResetCodeRecord>;

  abstract findLatestActiveByUserId(
    userId: string,
  ): Promise<PasswordResetCodeRecord | null>;

  abstract incrementAttempts(id: string): Promise<number>;

  abstract markUsed(id: string): Promise<void>;
}
