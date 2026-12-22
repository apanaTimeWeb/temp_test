// RESPONSIBILITY: Pure scrypt password hashing and temporary password generation helpers for staff directory.
// FLOW: AdminStaffDirectoryService -> admin-staff-directory-password.helper.ts -> scrypt hash / temp password

import { randomBytes, scryptSync } from 'node:crypto';

export function hashStaffPassword(plainPassword: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(plainPassword, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function generateTemporaryStaffPassword(): string {
  const hex = randomBytes(4).toString('hex').toUpperCase();
  const digits = (randomBytes(1).readUInt8(0) % 90) + 10;
  return `Mgr@${hex}#${digits}`;
}
