// RESPONSIBILITY: Repository for TENANT_DB admin_coupons (Rule 7).
// FLOW: AdminMembersCouponsService -> AdminMembersCouponsRepository -> PostgreSQL (admin_coupons)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersCouponsMapper,
  type AdminCouponDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersCouponDomain } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-domain/admin-members-coupons.domain.js';

@Injectable()
export class AdminMembersCouponsRepository {
  constructor(private readonly mapper: AdminMembersCouponsMapper) {}

  /**
   * [Scope: TENANT_DB] Lists coupons for a tenant with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
    branchApplicability?: string,
  ): Promise<{ items: AdminMembersCouponDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE library_id = $1::uuid AND deleted_at IS NULL`;
    if (status) {
      params.push(status);
      whereSql += ` AND status = $${params.length}`;
    }
    if (branchApplicability && !branchApplicability.toLowerCase().startsWith('all')) {
      params.push(`%${branchApplicability}%`);
      const idx = params.length;
      whereSql += ` AND (branch_applicability IS NULL OR branch_applicability ILIKE 'all%' OR branch_applicability ILIKE $${idx})`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (code ILIKE $${idx} OR COALESCE(branch_applicability, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_coupons${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT id::text AS id, library_id::text AS library_id, code, discount_type, discount_value, currency,
              used_count, max_uses, valid_until::text AS valid_until, branch_applicability, status, created_at
       FROM public.admin_coupons${whereSql}
       ORDER BY created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminCouponDbRow[];
    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Creates a coupon for a tenant.
   */
  async createCoupon(
    manager: EntityManager,
    input: {
      libraryId: string;
      code: string;
      discountType: 'FLAT' | 'PERCENT';
      discountValue: number;
      currency: string;
      maxUses: number;
      validUntil: string;
      branchApplicability: string | null;
    },
  ): Promise<AdminMembersCouponDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_coupons
        (id, library_id, code, discount_type, discount_value, currency, used_count, max_uses, valid_until, branch_applicability, status, revision)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, 0, $7, $8::date, $9, 'ACTIVE', 0)
       RETURNING id::text AS id, library_id::text AS library_id, code, discount_type, discount_value, currency,
                 used_count, max_uses, valid_until::text AS valid_until, branch_applicability, status, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.code,
        input.discountType,
        input.discountValue,
        input.currency,
        input.maxUses,
        input.validUntil,
        input.branchApplicability,
      ],
    )) as AdminCouponDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('COUPON_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates coupon status/limits scoped to libraryId.
   */
  async updateCoupon(
    manager: EntityManager,
    libraryId: string,
    couponId: string,
    patch: { status?: string; maxUses?: number; validUntil?: string },
  ): Promise<AdminMembersCouponDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_coupons
       SET status = COALESCE($3, status),
           max_uses = COALESCE($4::int, max_uses),
           valid_until = COALESCE($5::date, valid_until),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, code, discount_type, discount_value, currency,
                 used_count, max_uses, valid_until::text AS valid_until, branch_applicability, status, created_at`,
      [libraryId, couponId, patch.status ?? null, patch.maxUses ?? null, patch.validUntil ?? null],
    )) as AdminCouponDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Soft-deletes a coupon scoped to libraryId.
   */
  async softDeleteCoupon(manager: EntityManager, libraryId: string, couponId: string): Promise<boolean> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_coupons
       SET deleted_at = clock_timestamp(), updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
       RETURNING id::text AS id`,
      [libraryId, couponId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }
}
