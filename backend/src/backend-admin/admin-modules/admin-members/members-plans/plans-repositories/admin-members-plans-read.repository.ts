// RESPONSIBILITY: Parameterized read, row-lock, and pricing-rules query SQL for admin_membership_plans.
// FLOW: AdminMembersPlansRepository -> read.repository.ts -> PostgreSQL

import {
  escapePlanLikePattern,
  mapPlanRow,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-mappers/admin-members-plans.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersPlanDomain,
  AdminMembersPricingRulesDomain,
} from '@/backend-admin/admin-modules/admin-members/members-plans/plans-domain/admin-members-plans.domain.js';
import type {
  AdminMembershipPlanDbRow,
  AdminPlanListFilter,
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
            p.branch_applicability, p.status::text AS status,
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

export async function lockPlanForUpdate(
  manager: EntityManager,
  libraryId: string,
  planId: string,
): Promise<AdminMembershipPlanDbRow | null> {
  const rows = (await manager.query(
    `SELECT p.id::text AS id, p.library_id::text AS library_id, p.name, p.price_minor::text AS price_minor, p.currency,
            p.duration_label, p.duration_days, p.features, p.shift_rates_minor, p.multi_shift_discount,
            p.branch_applicability, p.status::text AS status, p.created_at
       FROM public.admin_membership_plans p
      WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND p.deleted_at IS NULL
      FOR UPDATE OF p`,
    [libraryId, planId],
  )) as AdminMembershipPlanDbRow[];
  return rows[0] ?? null;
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
