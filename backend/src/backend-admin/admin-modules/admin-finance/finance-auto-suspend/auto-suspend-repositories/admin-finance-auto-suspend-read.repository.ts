// RESPONSIBILITY: Parameterized read SQL queries and row locks for finance auto-suspend.
// FLOW: AdminFinanceAutoSuspendRepository -> read.repository.ts -> PostgreSQL

import {
  ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY,
  ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import {
  mapAutoSuspendRuleRow,
  mapSuspendedMemberRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';
import type {
  AutoSuspendRuleSqlRow,
  SuspendedMemberItem,
  SuspendedMemberSqlRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-types/admin-finance-auto-suspend.types.js';

export async function branchExistsForLibrary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id
       FROM public.branches
      WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [branchId, libraryId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function queryAutoSuspendRulesList(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  page = 1,
  limit = 25,
): Promise<{ items: AdminFinanceAutoSuspendRuleDomain[]; total: number }> {
  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total
       FROM public.admin_auto_suspend_rules
      WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL`,
    [libraryId, branchId ?? null],
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
  const rows = (await manager.query(
    `SELECT id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, enabled,
            overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, send_whatsapp_warning, updated_at
       FROM public.admin_auto_suspend_rules
      WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid) AND deleted_at IS NULL
      ORDER BY updated_at DESC, id DESC
      LIMIT $3 OFFSET $4`,
    [libraryId, branchId ?? null, safeLimit, offset],
  )) as AutoSuspendRuleSqlRow[];

  return { items: rows.map(mapAutoSuspendRuleRow), total };
}

export async function findExistingRuleByBranch(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
): Promise<{
  enabled?: boolean;
  overdue_grace_days?: number;
  max_consecutive_absent_days?: number;
  release_seat_on_suspend?: boolean;
  send_whatsapp_warning?: boolean;
} | null> {
  const rows = (await manager.query(
    `SELECT enabled, overdue_grace_days, max_consecutive_absent_days, release_seat_on_suspend, send_whatsapp_warning
       FROM public.admin_auto_suspend_rules
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{
    enabled?: boolean;
    overdue_grace_days?: number;
    max_consecutive_absent_days?: number;
    release_seat_on_suspend?: boolean;
    send_whatsapp_warning?: boolean;
  }>;
  return rows[0] ?? null;
}

export async function findMemberForRestoreLock(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  branchId?: string,
): Promise<{ id: string; branchId: string | null; status: string } | null> {
  const rows = (await manager.query(
    `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.status::text AS status
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND ($3::uuid IS NULL OR m.branch_id = $3::uuid) AND m.deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ id: string; branch_id: string | null; status: string }>;
  if (!rows[0]) return null;
  return { id: rows[0].id, branchId: rows[0].branch_id, status: rows[0].status };
}

export async function querySuspendedMembersList(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  page = 1,
  limit = 50,
): Promise<{ items: SuspendedMemberItem[]; total: number }> {
  const countRows = (await manager.query(
    `SELECT COUNT(*)::int AS total
       FROM public.admin_members
      WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid)
        AND status::text = 'SUSPENDED' AND deleted_at IS NULL`,
    [libraryId, branchId ?? null],
  )) as Array<{ total: number }>;
  const total = Number(countRows[0]?.total ?? 0);

  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
  const rows = (await manager.query(
    `WITH tenant_tz AS (
       SELECT COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $5::text
       ) AS tz
     ),
     bounds AS (
       SELECT (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
     )
     SELECT m.id::text AS id, m.name, m.member_code, m.phone,
            m.branch_id::text AS branch_id, b.name AS branch_name,
            p.name AS plan_name, s.seat_code AS seat_number, sh.name AS shift_name,
            m.due_fee_minor::text AS due_fee_minor,
            COALESCE(NULLIF(TRIM(m.currency), ''), $6::text) AS currency,
            GREATEST(0, COALESCE((bounds.today - m.expiry_date)::int, 0), COALESCE(m.consecutive_absent_days, 0))::int AS days_overdue,
            m.status::text AS status, COALESCE(m.suspended_since, m.updated_at) AS suspended_since, m.created_at, m.updated_at
       FROM public.admin_members m
       CROSS JOIN bounds
       LEFT JOIN public.branches b ON b.id = m.branch_id AND b.library_id = m.library_id AND b.deleted_at IS NULL
       LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND ($2::uuid IS NULL OR m.branch_id = $2::uuid)
        AND m.status::text = 'SUSPENDED' AND m.deleted_at IS NULL
      ORDER BY m.updated_at DESC, m.id DESC
      LIMIT $3 OFFSET $4`,
    [libraryId, branchId ?? null, safeLimit, offset, ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_TIMEZONE, ADMIN_FINANCE_AUTO_SUSPEND_DEFAULT_CURRENCY],
  )) as SuspendedMemberSqlRow[];

  return { total, items: rows.map(mapSuspendedMemberRow) };
}
