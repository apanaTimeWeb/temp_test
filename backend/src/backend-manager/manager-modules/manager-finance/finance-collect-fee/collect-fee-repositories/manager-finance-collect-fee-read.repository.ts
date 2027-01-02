// RESPONSIBILITY: Read-only parameterized SQL queries for student lookup, plan details, coupon checks, and tenant date.
// FLOW: ManagerFinanceCollectFeeService | ManagerFinanceCollectFeeRepository -> ManagerFinanceCollectFeeReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_COLLECT_FEE_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';
import {
  ManagerFinanceCollectFeeForbiddenException,
  ManagerFinanceCollectFeeNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-exceptions/manager-finance-collect-fee.exceptions.js';
import { ManagerFinanceCollectFeeMapper } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-mappers/manager-finance-collect-fee.mapper.js';
import { validateCouponQuery } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-coupon.helper.js';
import { resolveCanonicalLockerPolicy } from '@/core/utils/locker-pricing.utils.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerCollectFeeCouponValidationDomain,
  ManagerCollectFeeLookupItemDomain,
  ManagerCollectFeeStudentPlanDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-domain/manager-finance-collect-fee.domain.js';
import type {
  ManagerCollectFeeActorContext,
  ManagerCollectFeeLookupFilters,
  ManagerCollectFeeLookupRow,
  ManagerCollectFeeStudentPlanRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

@Injectable()
export class ManagerFinanceCollectFeeReadRepository {
  /** Verifies that a branch belongs to the tenant library and is active. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Resolves tenant business date using the library timezone instead of server clock. */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }

  /** Lists students eligible for fee collection with branch joins, BigInt text casts, COUNT(*), and tie-breaker. */
  async lookupStudents(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerCollectFeeLookupFilters,
  ): Promise<{ items: ManagerCollectFeeLookupItemDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (filters.q?.trim()) {
      const escaped = filters.q.trim().replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.phone ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_COLLECT_FEE_LIMITS.LOOKUP_LIMIT_MAX, Math.max(1, filters.limit ?? 25));
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT m.id, m.member_code AS "smartId", m.name, m.phone, m.branch_id AS "branchId",
              p.name AS "planName", COALESCE((
                SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                  FROM public.admin_shifts sh2
                 WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
                   AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
              ), s.name, 'General') AS "shiftName",
              COALESCE(st.seat_code, 'Unassigned') AS "seatNumber", m.expiry_date::text AS "validUpto",
              COALESCE(m.status::text, 'ACTIVE') AS status,
              COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText",
              COALESCE(m.total_paid_minor, 0)::bigint::text AS "totalPaidMinorText",
              m.currency, m.fee_status::text AS "feeStatus"
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
         LEFT JOIN public.admin_shifts s ON s.id = m.shift_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_seats st ON st.id = m.seat_id AND st.library_id = m.library_id AND st.branch_id = m.branch_id AND st.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.due_fee_minor DESC, m.name ASC, m.id ASC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerCollectFeeLookupRow[];
    return { items: rows.map((r) => ManagerFinanceCollectFeeMapper.toLookupDomain(r)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  /** Loads active plan and pending due balance for a single student with cross-branch check. */
  async getStudentPlan(
    manager: EntityManager,
    libraryId: string,
    studentId: string,
    actor: ManagerCollectFeeActorContext,
  ): Promise<ManagerCollectFeeStudentPlanDomain> {
    const rows = (await manager.query(
      `SELECT m.id AS "studentId", m.member_code AS "smartId", m.name, m.branch_id AS "branchId",
              m.plan_id AS "planId", p.name AS "planName",
              COALESCE(p.price_minor, 0)::bigint::text AS "planPriceMinorText",
              p.duration_days::int AS "planDurationDays",
              COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText",
              COALESCE((
                SELECT SUM(GREATEST(0, COALESCE(f.amount_minor, 0) - COALESCE(f.waived_minor, 0) - COALESCE(f.paid_minor, 0)))
                  FROM public.manager_fines f
                 WHERE f.library_id = m.library_id AND f.branch_id = m.branch_id AND f.member_id = m.id
                   AND f.status::text IN ('PENDING', 'PARTIAL', 'OVERDUE') AND f.deleted_at IS NULL
              ), 0)::bigint::text AS "openFineMinorText",
              m.currency, m.expiry_date::text AS "expiryDate"
         FROM public.admin_members m
         LEFT JOIN public.admin_membership_plans p ON p.id = m.plan_id AND p.library_id = m.library_id AND p.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
      [libraryId, studentId],
    )) as ManagerCollectFeeStudentPlanRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinanceCollectFeeNotFoundException('Member not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinanceCollectFeeForbiddenException('Cross-branch access denied');
    }
    const lockerPolicy = await resolveCanonicalLockerPolicy(manager, libraryId, row.branchId);
    return ManagerFinanceCollectFeeMapper.toStudentPlanDomain({
      ...row,
      lockerRentMinor: lockerPolicy?.monthlyRentMinor ?? 0,
    });
  }

  /** Resolves a verified actorId UUID to admin_staff.name, users.display_name, or users.email (never returns a raw UUID). */
  async resolveActorDisplayName(manager: EntityManager, libraryId: string, actorId: string | undefined): Promise<string> {
    const trimmed = actorId?.trim();
    if (!trimmed) return 'SYSTEM';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return trimmed;
    const rows = (await manager.query(
      `SELECT COALESCE(
         (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
           WHERE st.library_id = $2::uuid AND st.deleted_at IS NULL
             AND (st.id::text = $1 OR st.master_user_id::text = $1)
           LIMIT 1),
         (SELECT COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.email), ''))
            FROM public.users u
           WHERE u.id = $1::uuid AND u.deleted_at IS NULL
           LIMIT 1),
         'SYSTEM'
       ) AS display_name`,
      [trimmed, libraryId],
    )) as Array<{ display_name?: string | null }>;
    const resolved = rows[0]?.display_name?.trim();
    return resolved && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolved) ? resolved : 'SYSTEM';
  }

  /** Delegates coupon validation to shared coupon helper. */
  validateCoupon(
    manager: EntityManager,
    libraryId: string,
    input: { code: string; memberId?: string; branchId?: string; amountMinor?: number; businessDate: string },
    actor: ManagerCollectFeeActorContext,
    forUpdate = false,
  ): Promise<ManagerCollectFeeCouponValidationDomain> {
    return validateCouponQuery(manager, libraryId, input, actor, forUpdate);
  }
}
