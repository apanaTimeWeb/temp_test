// RESPONSIBILITY: Read-only lookup SQL helpers (branch, timezone business date, actor display name) keeping base repository <= 200 lines (Rule 75).
// FLOW: ManagerAccountingDailySettlementRepositoryBase -> manager-accounting-daily-settlement-lookup.helper.ts -> PostgreSQL

import { MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

import type { EntityManager } from 'typeorm';

const UUID_LOOKUP_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function settlementBranchBelongsToLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [branchId, libraryId],
  )) as Array<{ ok?: number }>;
  return rows.length > 0;
}

export async function resolveSettlementDefaultBranchId(
  manager: EntityManager,
  libraryId: string,
): Promise<string | undefined> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
    [libraryId],
  )) as Array<{ id: string }>;
  return rows[0]?.id;
}

export async function resolveSettlementTenantBusinessDate(
  manager: EntityManager,
  libraryId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT (NOW() AT TIME ZONE COALESCE(
       (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
       $2::text
     ))::date::text AS "businessDate"`,
    [libraryId, MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE],
  )) as Array<{ businessDate?: string }>;
  return (
    rows[0]?.businessDate ??
    new Intl.DateTimeFormat('en-CA', { timeZone: MANAGER_DAILY_SETTLEMENT_DEFAULT_TIMEZONE }).format(new Date())
  );
}

export async function resolveSettlementActorDisplayName(
  manager: EntityManager,
  actorId: string,
): Promise<string | null> {
  const trimmed = actorId?.trim() ?? '';
  if (!UUID_LOOKUP_RE.test(trimmed)) return trimmed || null;
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(username), ''), NULLIF(BTRIM(email), '')) AS "displayName"
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [trimmed],
  )) as Array<{ displayName?: string | null }>;
  return rows[0]?.displayName?.trim() || null;
}
