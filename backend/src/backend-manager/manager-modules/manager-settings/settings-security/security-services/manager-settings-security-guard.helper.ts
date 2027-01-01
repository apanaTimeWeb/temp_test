// RESPONSIBILITY: Pure validation, branch-scope, async scrypt password, and PG error helpers for settings-security.
// FLOW: service | repositories -> manager-settings-security-guard.helper.ts

import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

import { HttpException } from '@nestjs/common';
import { z } from 'zod';

import {
  ManagerSettingsSecurityConflictException,
  ManagerSettingsSecurityDatabaseUnavailableException,
  ManagerSettingsSecurityForbiddenException,
  ManagerSettingsSecurityNotFoundException,
  ManagerSettingsSecurityTransactionFailedException,
  ManagerSettingsSecurityValidationException,
} from '@/backend-manager/manager-modules/manager-settings/settings-security/security-exceptions/manager-settings-security.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';
import type { ManagerSecurityActorContext } from '@/backend-manager/manager-modules/manager-settings/settings-security/security-types/manager-settings-security.types.js';

const scryptAsync = promisify(scrypt);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

// Canonical password policy shared 1:1 with DTO & Frontend Zod schema.
export const MANAGER_PASSWORD_POLICY_RE = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,128}$/;

export const ManagerChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required').max(128),
    newPassword: z
      .string()
      .min(12, 'New password must be at least 12 characters')
      .max(128, 'New password must be at most 128 characters')
      .regex(/[A-Z]/, 'New password must include an uppercase letter')
      .regex(/[a-z]/, 'New password must include a lowercase letter')
      .regex(/[0-9]/, 'New password must include a number')
      .regex(/[^A-Za-z0-9]/, 'New password must include a special character'),
    confirmPassword: z.string().min(1, 'Confirm password is required').max(128),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'New password and confirmation do not match', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'New password must be different from current password', path: ['newPassword'] });

export function generateRandomBase32TotpSecret(): string {
  const bytes = randomBytes(20);
  let output = '';
  for (let i = 0; i < bytes.length; i += 1) output += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  return output;
}

export async function verifyScryptPasswordAsync(raw: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  const expected = Buffer.from(parts[1], 'hex');
  const derived = (await scryptAsync(raw, parts[0], 64)) as Buffer;
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

export async function hashScryptPasswordAsync(raw: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(raw, salt, 64)) as Buffer;
  return `${salt}:${derived.toString('hex')}`;
}

export function assertSecurityUuid(val: string | undefined, field: string): string {
  const trimmed = val?.trim().toLowerCase();
  if (!trimmed || !UUID_RE.test(trimmed)) throw new ManagerSettingsSecurityValidationException(`Valid ${field} UUID is required`);
  return trimmed;
}

export function toSecurityUuidOrNull(val: string | undefined): string | null {
  const trimmed = val?.trim().toLowerCase();
  return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
}

export function assertSecurityDb(dataSource: DataSource | undefined): DataSource {
  if (!dataSource || !dataSource.isInitialized) throw new ManagerSettingsSecurityDatabaseUnavailableException();
  return dataSource;
}

export function resolveScopedSecurityBranch(requestedBranchId: string | undefined, actor: ManagerSecurityActorContext): string | undefined {
  const validReq = requestedBranchId?.trim() ? assertSecurityUuid(requestedBranchId, 'branchId') : undefined;
  const validActor = actor.actorBranchId?.trim() ? assertSecurityUuid(actor.actorBranchId, 'actorBranchId') : undefined;
  if (validActor && validReq && validActor !== validReq) throw new ManagerSettingsSecurityForbiddenException('Cross-branch access denied');
  return validActor ?? validReq;
}

export function resolveSecurityRequestId(actor: ManagerSecurityActorContext): string {
  return actor.requestId?.trim() || randomUUID();
}

export async function assertSecurityBranchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<void> {
  const rows = (await manager.query(
    `SELECT id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  if (!rows[0]) throw new ManagerSettingsSecurityNotFoundException('Branch not found in library');
}

export async function runSecurityOp<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpException) throw err;
    const code = (err as { code?: string; driverError?: { code?: string } } | null)?.driverError?.code ?? (err as { code?: string } | null)?.code;
    if (code === '23505') throw new ManagerSettingsSecurityConflictException('Security record conflict');
    if (code === '22P02' || code === '22001' || code === '23503') throw new ManagerSettingsSecurityValidationException('Invalid security input');
    throw new ManagerSettingsSecurityTransactionFailedException();
  }
}
