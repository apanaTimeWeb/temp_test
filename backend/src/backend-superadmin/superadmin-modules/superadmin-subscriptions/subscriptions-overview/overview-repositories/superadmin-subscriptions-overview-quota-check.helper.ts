// RESPONSIBILITY: Owner-local plan-change downgrade quota guard verifying all 6 live resource counts against target SaaS plan limits (Rule 7, BILL-11).
// FLOW: UpdateService / ActionService / SearchRepository -> assertPlanDowngradeQuotasAsync -> PostgreSQL

import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { resolveLibraryStorageDir } from '@/core/storage/core-local-file-storage.service.js';
import { SuperadminSubscriptionsOverviewConflictException } from '@/backend-superadmin/superadmin-modules/superadmin-subscriptions/subscriptions-overview/overview-exceptions/superadmin-subscriptions-overview-exceptions.js';

async function computeDirBytes(rootDir: string): Promise<bigint> {
  let entries;
  try {
    entries = await readdir(rootDir, { withFileTypes: true });
  } catch {
    return 0n;
  }
  let total = 0n;
  for (const entry of entries) {
    const full = path.join(rootDir, entry.name);
    if (entry.isDirectory()) total += await computeDirBytes(full);
    else if (entry.isFile()) {
      try { total += BigInt((await stat(full)).size); } catch { /* skip transient file */ }
    }
  }
  return total;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface QueryExecutor {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

interface PlanLimitsRow {
  readonly branch_limit: number | string | null;
  readonly member_limit: number | string | null;
  readonly staff_limit: number | string | null;
  readonly seat_limit: number | string | null;
  readonly locker_limit: number | string | null;
  readonly admin_limit: number | string | null;
  readonly storage_limit_bytes: number | string | null;
}

const RESOURCE_CHECKS: ReadonlyArray<{
  readonly key: 'BRANCHES' | 'MEMBERS' | 'STAFF' | 'SEATS' | 'LOCKERS' | 'ADMINS';
  readonly column: keyof PlanLimitsRow;
  readonly countSql: string;
}> = [
  {
    key: 'BRANCHES',
    column: 'branch_limit',
    countSql: "SELECT COUNT(*)::int AS total FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL AND LOWER(COALESCE(status, 'active')) <> 'closed'",
  },
  {
    key: 'MEMBERS',
    column: 'member_limit',
    countSql: "SELECT COUNT(*)::int AS total FROM public.admin_members WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'SUSPENDED', 'PENDING')",
  },
  {
    key: 'STAFF',
    column: 'staff_limit',
    countSql: 'SELECT COUNT(*)::int AS total FROM public.admin_staff WHERE library_id = $1::uuid AND deleted_at IS NULL',
  },
  {
    key: 'SEATS',
    column: 'seat_limit',
    countSql: 'SELECT COUNT(*)::int AS total FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL',
  },
  {
    key: 'LOCKERS',
    column: 'locker_limit',
    countSql: 'SELECT COUNT(*)::int AS total FROM public.admin_lockers WHERE library_id = $1::uuid AND deleted_at IS NULL',
  },
  {
    key: 'ADMINS',
    column: 'admin_limit',
    countSql: `SELECT COUNT(DISTINCT rua.user_id)::int AS total FROM public.role_user_assignments rua INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL WHERE rua.library_id = $1::uuid AND rua.deleted_at IS NULL AND LOWER(r.name) = 'admin'`,
  },
];

function parseLimit(raw: number | string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
}

/** Rejects plan changes/downgrades when any current live tenant resource count exceeds the target plan's non-null limit. */
export async function assertPlanDowngradeQuotasAsync(
  executor: QueryExecutor,
  params: { readonly libraryId: string; readonly planId?: string; readonly planName: string },
): Promise<void> {
  const libId = params.libraryId?.trim() ?? '';
  if (!UUID_RE.test(libId)) return;

  const byId = params.planId && UUID_RE.test(params.planId.trim()) ? params.planId.trim() : null;
  const planRows = (await executor.query(
    byId
      ? `SELECT branch_limit, member_limit, staff_limit, seat_limit, locker_limit, admin_limit, storage_limit_bytes::text AS storage_limit_bytes
           FROM public.superadmin_saas_plans
          WHERE deleted_at IS NULL AND id = $1::uuid
          LIMIT 1`
      : `SELECT branch_limit, member_limit, staff_limit, seat_limit, locker_limit, admin_limit, storage_limit_bytes::text AS storage_limit_bytes
           FROM public.superadmin_saas_plans
          WHERE deleted_at IS NULL AND LOWER(BTRIM(name)) = LOWER(BTRIM($1))
          ORDER BY active DESC, updated_at DESC, id DESC
          LIMIT 1`,
    [byId ?? params.planName.trim()],
  )) as PlanLimitsRow[];

  const limits = planRows[0];
  if (!limits) return;

  const violations: string[] = [];
  for (const check of RESOURCE_CHECKS) {
    const cap = parseLimit(limits[check.column]);
    if (cap === null) continue;
    const rows = (await executor.query(check.countSql, [libId])) as Array<{ total?: string | number }>;
    const used = Math.trunc(Number(rows[0]?.total ?? 0));
    if (used > cap) {
      violations.push(`${check.key}=${used}/${cap}`);
    }
  }
  const rawStorageCap = limits.storage_limit_bytes !== null && limits.storage_limit_bytes !== undefined
    ? String(limits.storage_limit_bytes).trim()
    : '';
  if (/^\d+$/.test(rawStorageCap)) {
    const storageCap = BigInt(rawStorageCap);
    const libRoot = path.dirname(path.dirname(resolveLibraryStorageDir(libId, 'staff/photos')));
    const usedBytes = await computeDirBytes(libRoot);
    if (usedBytes > storageCap) {
      violations.push(`STORAGE=${usedBytes.toString()}/${storageCap.toString()}`);
    }
  }
  if (violations.length > 0) {
    throw new SuperadminSubscriptionsOverviewConflictException(
      `SUBSCRIPTIONS.OVERVIEW.DOWNGRADE_QUOTA_EXCEEDED:${violations.join(',')}`,
    );
  }
}
