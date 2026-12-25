// RESPONSIBILITY: Pure scrypt password hashing and temporary password generation helpers for staff directory.
// FLOW: AdminStaffDirectoryService -> admin-staff-directory-password.helper.ts -> scrypt hash / temp password

import { randomBytes, scryptSync } from 'node:crypto';

export function hashStaffPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

const TEMP_PASSWORD_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const TEMP_PASSWORD_LOWER = 'abcdefghijkmnopqrstuvwxyz';
const TEMP_PASSWORD_DIGIT = '23456789';
const TEMP_PASSWORD_SYMBOL = '!@#$%*-_';
const TEMP_PASSWORD_LENGTH = 20;

function pickFromAlphabet(alphabet: string): string {
  const index = randomBytes(1).readUInt8(0) % alphabet.length;
  return alphabet.charAt(index);
}

/**
 * Generates a cryptographically random temporary password.
 * Guarantees >= 16 chars with mixed classes and is NEVER derived from username, email, or name (AD-U28-B03).
 */
export function generateTemporaryStaffPassword(): string {
  const pools = [TEMP_PASSWORD_UPPER, TEMP_PASSWORD_LOWER, TEMP_PASSWORD_DIGIT, TEMP_PASSWORD_SYMBOL];
  const combined = pools.join('');
  const chars: string[] = pools.map((pool) => pickFromAlphabet(pool));
  while (chars.length < TEMP_PASSWORD_LENGTH) chars.push(pickFromAlphabet(combined));
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomBytes(1).readUInt8(0) % (i + 1);
    [chars[i], chars[j]] = [chars[j]!, chars[i]!];
  }
  return chars.join('');
}
