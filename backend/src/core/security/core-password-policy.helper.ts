// RESPONSIBILITY: Reusable zero-business helper for platform password policy loading, complexity checks, scrypt history reuse, and history pruning.
// FLOW: Password-change services/repositories -> core-password-policy.helper.ts -> PostgreSQL (superadmin_security_password_policy_records, user_password_history)

import { randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import type { EntityManager } from 'typeorm';

export interface CorePlatformPasswordPolicy {
  readonly minLength: number;
  readonly requireUpper: boolean;
  readonly requireLower: boolean;
  readonly requireNumbers: boolean;
  readonly requireSymbol: boolean;
  readonly preventHistoryCount: number;
}

const DEFAULT_POLICY: CorePlatformPasswordPolicy = {
  minLength: 12, requireUpper: true, requireLower: true, requireNumbers: true, requireSymbol: true, preventHistoryCount: 5,
};

const readPgCode = (err: unknown): string | undefined => {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: unknown; driverError?: { code?: unknown } };
  return typeof e.code === 'string' ? e.code : typeof e.driverError?.code === 'string' ? e.driverError.code : undefined;
};

export function verifyCoreScryptHash(plain: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) return false;
  const expected = Buffer.from(expectedHex, 'hex');
  if (expected.length === 0) return false;
  try {
    const actual = scryptSync(plain, salt, expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function loadCorePlatformPasswordPolicy(
  manager: Pick<EntityManager, 'query'>,
): Promise<CorePlatformPasswordPolicy> {
  try {
    const rows = (await manager.query(
      `SELECT length, upper, require_lowercase, require_numbers, symbol, prevent_history_count
         FROM public.superadmin_security_password_policy_records
        WHERE policy_key = 'default' AND deleted_at IS NULL
        ORDER BY updated_at DESC NULLS LAST LIMIT 1`,
    )) as Array<{
      length?: number | null; upper?: boolean | null; require_lowercase?: boolean | null;
      require_numbers?: boolean | null; symbol?: boolean | null; prevent_history_count?: number | null;
    }>;
    const row = rows[0];
    if (!row) return DEFAULT_POLICY;
    return {
      minLength: Math.min(128, Math.max(8, Number(row.length ?? 12))),
      requireUpper: row.upper !== false,
      requireLower: row.require_lowercase !== false,
      requireNumbers: row.require_numbers !== false,
      requireSymbol: row.symbol !== false,
      preventHistoryCount: Math.max(0, Number(row.prevent_history_count ?? 5)),
    };
  } catch (err) {
    if (readPgCode(err) === '42P01') return DEFAULT_POLICY;
    throw err;
  }
}

/** Returns a violation message if `plainPassword` fails policy, or `null` when compliant. */
export function validateCorePasswordComplexity(plainPassword: string, policy: CorePlatformPasswordPolicy): string | null {
  if (plainPassword.length < policy.minLength) return `New password must be at least ${policy.minLength} characters per platform security policy`;
  if (policy.requireUpper && !/[A-Z]/.test(plainPassword)) return 'New password must include an uppercase letter';
  if (policy.requireLower && !/[a-z]/.test(plainPassword)) return 'New password must include a lowercase letter';
  if (policy.requireNumbers && !/[0-9]/.test(plainPassword)) return 'New password must include a number';
  if (policy.requireSymbol && !/[^A-Za-z0-9]/.test(plainPassword)) return 'New password must include a special character';
  return null;
}

/** Returns `true` when `plainPassword` matches the current hash or any of the last `preventHistoryCount` hashes. */
export async function isCorePasswordReused(
  manager: Pick<EntityManager, 'query'>,
  userId: string,
  plainPassword: string,
  currentHash: string | null | undefined,
  preventHistoryCount: number,
): Promise<boolean> {
  if (verifyCoreScryptHash(plainPassword, currentHash)) return true;
  if (preventHistoryCount <= 0) return false;
  const safeLimit = Math.min(Math.max(1, Math.trunc(preventHistoryCount)), 25);
  try {
    const rows = (await manager.query(
      `SELECT password_hash FROM public.user_password_history WHERE user_id = $1::uuid ORDER BY created_at DESC LIMIT $2`,
      [userId, safeLimit],
    )) as Array<{ password_hash?: string | null }>;
    return rows.some((row) => verifyCoreScryptHash(plainPassword, row.password_hash));
  } catch (err) {
    if (readPgCode(err) === '42P01') return false;
    throw err;
  }
}

/** Persists a previous password hash into `public.user_password_history` and prunes older entries (42P01-safe). */
export async function recordCorePasswordHistory(
  manager: Pick<EntityManager, 'query'>,
  userId: string,
  previousHash: string | null | undefined,
  keepCount = 10,
): Promise<void> {
  if (!previousHash) return;
  const safeKeep = Math.min(Math.max(keepCount, 10), 25);
  try {
    await manager.query(`INSERT INTO public.user_password_history (id, user_id, password_hash) VALUES ($1::uuid, $2::uuid, $3)`, [randomUUID(), userId, previousHash]);
    await manager.query(
      `DELETE FROM public.user_password_history WHERE user_id = $1::uuid AND id NOT IN (SELECT id FROM public.user_password_history WHERE user_id = $1::uuid ORDER BY created_at DESC LIMIT $2)`,
      [userId, safeKeep],
    );
  } catch (err) {
    if (readPgCode(err) !== '42P01') throw err;
  }
}
