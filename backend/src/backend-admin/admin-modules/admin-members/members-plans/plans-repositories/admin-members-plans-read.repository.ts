// RESPONSIBILITY: Parameterized read, row-lock, and pricing-rules query SQL for admin_membership_plans.
// FLOW: AdminMembersPlansRepository -> read.repository.ts -> PostgreSQL

import {
  escapePlanLikePattern,
  mapPlanRow,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersPlanDomain,
  AdminMembersPlanShiftOptionDomain,
  AdminMembersPlansKpisDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type {
  AdminMembershipPlanDbRow,
  AdminPlanListFilter,
  AdminPlansKpisSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-types/admin-members-plans.types.js';

export async function queryPlansList(
  manager: EntityManager,
  filter: AdminPlanListFilter,
): Promise<{ items: AdminMembersPlanDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`;
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND p.status = $${params.length}::public.admin_membership_plans_status_enum`;
  }
  if (filter.search) {
    params.push(`%${escapePlanLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (p.name ILIKE $${idx} ESCAPE '\\' OR p.duration_label ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total FROM public.admin_membership_plans p${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];

  const rows = (await manager.query(
    `SELECT p.id::text AS id, p.library_id::text AS library_id, p.name, p.price_minor::text AS price_minor, p.currency,
            p.duration_label, p.duration_days, p.features, p.shift_rates_minor, p.multi_shift_discount,
            p.branch_applicability, p.applicable_shift_ids, p.shift_selection_mode,
            p.compare_price_minor::text AS compare_price_minor, p.status::text AS status,
            (SELECT COUNT(*)::int FROM public.admin_members am
              WHERE am.library_id = p.library_id AND am.plan_id = p.id
                AND am.status = 'ACTIVE'::public.admin_members_status_enum AND am.deleted_at IS NULL) AS subscribers,
            p.created_at
       FROM public.admin_membership_plans p${whereSql}
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as AdminMembershipPlanDbRow[];

  return { items: rows.map(mapPlanRow), total };
}

export async function queryPlansKpis(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminMembersPlansKpisDomain> {
  const params: unknown[] = [libraryId];
  const memberBranchSql = branchId ? ` AND am.branch_id = $2::uuid` : '';
  if (branchId) params.push(branchId);

  const rows = (await manager.query(
    `SELECT COUNT(*)::text AS total_plans,
            COUNT(*) FILTER (WHERE p.status = 'ACTIVE'::public.admin_membership_plans_status_enum)::text AS active_plans,
            COUNT(*) FILTER (WHERE p.status = 'INACTIVE'::public.admin_membership_plans_status_enum)::text AS inactive_plans,
            COALESCE((
              SELECT COUNT(*)::text
                FROM public.admin_members am
                INNER JOIN public.admin_membership_plans ap
                  ON ap.id = am.plan_id AND ap.library_id = am.library_id AND ap.deleted_at IS NULL
               WHERE am.library_id = $1::uuid
                 AND am.status = 'ACTIVE'::public.admin_members_status_enum
                 AND am.deleted_at IS NULL${memberBranchSql}
            ), '0') AS total_subscribers
       FROM public.admin_membership_plans p
      WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`,
    params,
  )) as AdminPlansKpisSqlRow[];
  const row = rows[0];
  return {
    totalPlans: Number.parseInt(String(row?.total_plans ?? '0'), 10) || 0,
    activePlans: Number.parseInt(String(row?.active_plans ?? '0'), 10) || 0,
    inactivePlans: Number.parseInt(String(row?.inactive_plans ?? '0'), 10) || 0,
    totalSubscribers: Number.parseInt(String(row?.total_subscribers ?? '0'), 10) || 0,
  };
}

export async function lockPlanForUpdate(
  manager: EntityManager,
  libraryId: string,
  planId: string,
): Promise<AdminMembershipPlanDbRow | null> {
  const rows = (await manager.query(
    `SELECT p.id::text AS id, p.library_id::text AS library_id, p.name, p.price_minor::text AS price_minor, p.currency,
            p.duration_label, p.duration_days, p.features, p.shift_rates_minor, p.multi_shift_discount,
            p.branch_applicability, p.applicable_shift_ids, p.shift_selection_mode,
            p.compare_price_minor::text AS compare_price_minor, p.status::text AS status, p.created_at
       FROM public.admin_membership_plans p
      WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND p.deleted_at IS NULL
      FOR UPDATE OF p`,
    [libraryId, planId],
  )) as AdminMembershipPlanDbRow[];
  return rows[0] ?? null;
}

export async function hasActivePlanSubscribers(
  manager: EntityManager,
  libraryId: string,
  planId: string,
): Promise<boolean> {
  // OPS-11: Include PENDING and SUSPENDED members so plans with in-flight/suspended subscribers cannot be deleted.
  const rows = (await manager.query(
    `SELECT 1 AS found
       FROM public.admin_members
      WHERE library_id = $1::uuid AND plan_id = $2::uuid
        AND status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED')
        AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, planId],
  )) as Array<{ found: number }>;
  return Boolean(rows[0]);
}

export async function queryPricingRules(
  manager: EntityManager,
  libraryId: string,
): Promise<AdminMembersPricingRulesDomain | null> {
  const rows = (await manager.query(
    `SELECT config
       FROM public.admin_library_pricing_rules
      WHERE library_id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId],
  )) as Array<{ config: AdminMembersPricingRulesDomain }>;
  return rows[0]?.config ?? null;
}

/** Reads active tenant shifts directly from same-DB public.admin_shifts for plan binding (zero cross-submodule coupling). */
export async function queryPlanShiftOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminMembersPlanShiftOptionDomain[]> {
  const params: unknown[] = [libraryId];
  let branchSql = '';
  if (branchId) {
    params.push(branchId);
    branchSql = ` AND s.branch_id = $2::uuid`;
  }
  const rows = (await manager.query(
    `SELECT s.id::text AS id, s.branch_id::text AS "branchId", b.name AS "branchName",
            s.name, COALESCE(s.start_time, '') AS "startTime", COALESCE(s.end_time, '') AS "endTime",
            COALESCE(s.monthly_price_minor, 0)::bigint::text AS "monthlyPriceMinor",
            COALESCE(s.active, true) AS active
       FROM public.admin_shifts s
       LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
      WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL AND s.active = true${branchSql}
      ORDER BY b.name ASC NULLS LAST, s.start_time ASC, s.name ASC, s.id ASC
      LIMIT 200`,
    params,
  )) as AdminMembersPlanShiftOptionDomain[];
  return rows;
}

/** Resolves optional branch UUID from branchApplicability string (UUID or branch name). */
export async function resolvePlanScopeBranchId(
  manager: EntityManager,
  libraryId: string,
  branchApplicability?: string | null,
): Promise<string | undefined> {
  const raw = (branchApplicability ?? '').trim();
  if (!raw || raw.toUpperCase() === 'ALL' || raw.toUpperCase() === 'ALL BRANCHES') return undefined;
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND (LOWER(id::text) = LOWER($2) OR LOWER(BTRIM(name)) = LOWER(BTRIM($2)))
      LIMIT 1`,
    [libraryId, raw],
  )) as Array<{ id: string }>;
  return rows[0]?.id;
}

/** Verifies every supplied shift UUID belongs to an active non-deleted shift in this tenant (and branch when scoped). */
export async function countValidTenantShifts(
  manager: EntityManager,
  libraryId: string,
  shiftIds: string[],
  branchId?: string,
): Promise<number> {
  if (shiftIds.length === 0) return 0;
  const params: unknown[] = [libraryId, shiftIds];
  let branchSql = '';
  if (branchId) {
    params.push(branchId);
    branchSql = ` AND branch_id = $3::uuid`;
  }
  const rows = (await manager.query(
    `SELECT COUNT(DISTINCT id)::int AS cnt
       FROM public.admin_shifts
      WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true AND id = ANY($2::uuid[])${branchSql}`,
    params,
  )) as Array<{ cnt: number }>;
  return Number(rows[0]?.cnt ?? 0);
}
