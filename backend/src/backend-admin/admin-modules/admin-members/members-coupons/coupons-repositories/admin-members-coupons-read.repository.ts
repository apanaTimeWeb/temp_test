// RESPONSIBILITY: Parameterized read and row-lock SQL queries for admin_coupons.
// FLOW: AdminMembersCouponsRepository -> read.repository.ts -> PostgreSQL

import { ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-constants/admin-members-coupons.constants.js';
import {
  escapeCouponLikePattern,
  mapCouponRow,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersCouponDomain,
  AdminMembersCouponsKpisDomain,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type {
  CouponKpisSqlRow,
  CouponListFilter,
  CouponSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

const COUPON_COLS = `
  id::text AS id, library_id::text AS library_id, code,
  discount_type::text AS discount_type, discount_value, currency,
  used_count, max_uses, valid_from::text AS valid_from, valid_until::text AS valid_until, branch_applicability,
  status::text AS status, created_at`;

export async function queryCouponsList(
  manager: EntityManager,
  filter: CouponListFilter,
): Promise<{ items: AdminMembersCouponDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND status = $${params.length}::public.admin_coupons_status_enum`;
  }
  if (filter.branchApplicability && !filter.branchApplicability.toLowerCase().startsWith('all')) {
    params.push(filter.branchApplicability.trim().toLowerCase());
    const idx = params.length;
    whereSql += ` AND (branch_applicability IS NULL OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches') OR EXISTS (SELECT 1 FROM unnest(string_to_array(LOWER(COALESCE(branch_applicability, '')), ',')) AS tok WHERE BTRIM(tok) = $${idx}))`;
  }
  if (filter.search) {
    params.push(`%${escapeCouponLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (code ILIKE $${idx} ESCAPE '\\' OR COALESCE(branch_applicability, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(`SELECT COUNT(*)::text AS total FROM public.admin_coupons${whereSql}`, params)) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const rows = (await manager.query(
    `SELECT ${COUPON_COLS} FROM public.admin_coupons${whereSql}
     ORDER BY created_at DESC, id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as CouponSqlRow[];
  return { items: rows.map(mapCouponRow), total };
}

export async function queryCouponsKpis(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  branchApplicability?: string,
): Promise<AdminMembersCouponsKpisDomain> {
  const params: unknown[] = [libraryId, ADMIN_MEMBERS_COUPONS_DEFAULT_TIMEZONE];
  let whereSql = ` WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    const idx = params.length;
    whereSql += ` AND (c.branch_applicability IS NULL OR LOWER(BTRIM(c.branch_applicability)) IN ('all', 'all branches') OR EXISTS (SELECT 1 FROM unnest(string_to_array(LOWER(COALESCE(c.branch_applicability, '')), ',')) AS tok WHERE BTRIM(tok) = LOWER($${idx}) OR EXISTS (SELECT 1 FROM public.branches b WHERE b.library_id = $1::uuid AND b.id = $${idx}::uuid AND b.deleted_at IS NULL AND LOWER(BTRIM(b.name)) = BTRIM(tok))))`;
  } else if (branchApplicability && !branchApplicability.toLowerCase().startsWith('all')) {
    params.push(branchApplicability.trim().toLowerCase());
    const idx = params.length;
    whereSql += ` AND (c.branch_applicability IS NULL OR LOWER(BTRIM(c.branch_applicability)) IN ('all', 'all branches') OR EXISTS (SELECT 1 FROM unnest(string_to_array(LOWER(COALESCE(c.branch_applicability, '')), ',')) AS tok WHERE BTRIM(tok) = $${idx}))`;
  }

  const rows = (await manager.query(
    `WITH tenant_tz AS (
       SELECT COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ) AS tz
     ),
     today_cte AS (
       SELECT (NOW() AT TIME ZONE tenant_tz.tz)::date AS today FROM tenant_tz
     )
     SELECT
       COUNT(*)::text AS total,
       COUNT(*) FILTER (
         WHERE c.status = 'ACTIVE'::public.admin_coupons_status_enum
           AND NOT (c.max_uses > 0 AND c.used_count >= c.max_uses)
           AND (c.valid_from IS NULL OR c.valid_from <= today_cte.today)
           AND c.valid_until >= today_cte.today
       )::text AS active,
       COUNT(*) FILTER (
         WHERE c.status = 'EXPIRED'::public.admin_coupons_status_enum
            OR (c.status = 'ACTIVE'::public.admin_coupons_status_enum
                AND NOT (c.max_uses > 0 AND c.used_count >= c.max_uses)
                AND c.valid_until < today_cte.today)
       )::text AS expired,
       COUNT(*) FILTER (
         WHERE c.status = 'DISABLED'::public.admin_coupons_status_enum
       )::text AS disabled,
       COUNT(*) FILTER (
         WHERE c.status = 'ACTIVE'::public.admin_coupons_status_enum
           AND c.max_uses > 0 AND c.used_count >= c.max_uses
       )::text AS exhausted,
       COALESCE(SUM(c.used_count), 0)::text AS total_used
     FROM public.admin_coupons c
     CROSS JOIN today_cte${whereSql}`,
    params,
  )) as CouponKpisSqlRow[];
  const row = rows[0];
  return {
    total: Number.parseInt(String(row?.total ?? '0'), 10) || 0,
    active: Number.parseInt(String(row?.active ?? '0'), 10) || 0,
    expired: Number.parseInt(String(row?.expired ?? '0'), 10) || 0,
    disabled: Number.parseInt(String(row?.disabled ?? '0'), 10) || 0,
    exhausted: Number.parseInt(String(row?.exhausted ?? '0'), 10) || 0,
    totalUsed: Number.parseInt(String(row?.total_used ?? '0'), 10) || 0,
  };
}

export async function lockCouponForUpdate(
  manager: EntityManager,
  libraryId: string,
  couponId: string,
): Promise<CouponSqlRow | null> {
  const rows = (await manager.query(
    `SELECT ${COUPON_COLS}
       FROM public.admin_coupons
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, couponId],
  )) as CouponSqlRow[];
  return rows[0] ?? null;
}
