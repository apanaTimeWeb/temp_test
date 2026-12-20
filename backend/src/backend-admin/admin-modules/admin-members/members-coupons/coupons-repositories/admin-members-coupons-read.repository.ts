// RESPONSIBILITY: Parameterized read and row-lock SQL queries for admin_coupons.
// FLOW: AdminMembersCouponsRepository -> read.repository.ts -> PostgreSQL

import {
  escapeCouponLikePattern,
  mapCouponRow,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';
import type {
  CouponListFilter,
  CouponSqlRow,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-types/admin-members-coupons.types.js';

const COUPON_COLS = `
  id::text AS id, library_id::text AS library_id, code,
  discount_type::text AS discount_type, discount_value, currency,
  used_count, max_uses, valid_until, branch_applicability,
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
    params.push(`%${escapeCouponLikePattern(filter.branchApplicability)}%`);
    const idx = params.length;
    whereSql += ` AND (branch_applicability IS NULL OR branch_applicability ILIKE 'all%' OR branch_applicability ILIKE $${idx} ESCAPE '\\')`;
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
