import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

const UPPERCASE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWERCASE_CHARS = 'abcdefghjkmnpqrstuvwxyz';
const DIGIT_CHARS = '23456789';
const ALL_TEMP_PASSWORD_CHARS = `${UPPERCASE_CHARS}${LOWERCASE_CHARS}${DIGIT_CHARS}`;

const DEFAULT_OTP_TTL_SECONDS = 60;

export function generateTemporaryPassword(length = 10): string {
  const safeLength = Math.max(6, length);
  const chars: string[] = [
    UPPERCASE_CHARS[randomInt(0, UPPERCASE_CHARS.length)],
    LOWERCASE_CHARS[randomInt(0, LOWERCASE_CHARS.length)],
    DIGIT_CHARS[randomInt(0, DIGIT_CHARS.length)],
    DIGIT_CHARS[randomInt(0, DIGIT_CHARS.length)],
  ];

  while (chars.length < safeLength) {
    chars.push(
      ALL_TEMP_PASSWORD_CHARS[randomInt(0, ALL_TEMP_PASSWORD_CHARS.length)],
    );
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function generateOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashOtpCode(userId: string, code: string): string {
  return createHash('sha256').update(`${userId}:${code}`).digest('hex');
}

export function verifyOtpCodeHash(
  userId: string,
  code: string,
  expectedHashHex: string,
): boolean {
  const candidateHex = hashOtpCode(userId, code);
  const candidateBuf = Buffer.from(candidateHex, 'hex');
  const expectedBuf = Buffer.from(expectedHashHex, 'hex');
  if (candidateBuf.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(candidateBuf, expectedBuf);
}

export function getPasswordResetOtpTtlSeconds(): number {
  const raw = process.env.PASSWORD_RESET_OTP_TTL_SECONDS;
  if (!raw) return DEFAULT_OTP_TTL_SECONDS;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 30 || parsed > 3600) {
    return DEFAULT_OTP_TTL_SECONDS;
  }
  return parsed;
}
