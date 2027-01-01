// RESPONSIBILITY: Parameterized read and ownership-check SQL queries for admin_refunds.
// FLOW: AdminFinanceRefundsRepository -> read.repository.ts -> PostgreSQL

import {
  escapeRefundsLikePattern,
  mapRefundRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-mappers/admin-finance-refunds.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinanceRefundDomain } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-domain/admin-finance-refunds.domain.js';
import type { RefundListFilter, RefundSqlRow } from '@/backend-admin/admin-modules/admin-finance/finance-refunds/refunds-types/admin-finance-refunds.types.js';

const TENANT_TZ_CTE = `WITH tz AS (
  SELECT COALESCE(
    (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
    'UTC'
  ) AS tz
)`;

const REFUND_SELECT_COLS = `
  r.id::text AS id, r.library_id::text AS library_id, r.branch_id::text AS branch_id,
  b.name AS branch_name, r.member_id::text AS member_id,
  m.name AS student_name, m.member_code AS smart_id,
  m.phone AS student_phone, m.email AS student_email,
  r.payment_id::text AS payment_id, r.security_deposit_id::text AS security_deposit_id,
  r.exit_date::text AS exit_date, r.deposit_held_minor::text AS deposit_held_minor,
  r.deduction_amount_minor::text AS deduction_amount_minor, r.refund_amount_minor::text AS refund_amount_minor,
  r.currency, r.reason, r.payment_method, r.rejection_reason, r.transaction_utr, r.beneficiary_account, r.receipt_number, r.notes, r.processed_date::text AS processed_date,
  r.status::text AS status, r.processed_by, r.created_at`;

const REFUND_FROM_JOINS = `
  FROM public.admin_refunds r
  CROSS JOIN tz
  LEFT JOIN public.admin_members m
    ON m.id = r.member_id AND m.library_id = r.library_id AND m.deleted_at IS NULL
  LEFT JOIN public.branches b
    ON b.id = r.branch_id AND b.library_id = r.library_id AND b.deleted_at IS NULL`;

export async function queryRefundsList(
  manager: EntityManager,
  filter: RefundListFilter,
): Promise<{ items: AdminFinanceRefundDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE r.library_id = $1::uuid AND r.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND r.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    const st = filter.status.trim().toUpperCase();
    if (st === 'PENDING' || st === 'REQUESTED') {
      whereSql += ` AND r.status::text IN ('PENDING', 'REQUESTED')`;
    } else if (st === 'PROCESSED' || st === 'DISBURSED') {
      whereSql += ` AND r.status::text IN ('PROCESSED', 'DISBURSED')`;
    } else {
      params.push(st);
      whereSql += ` AND r.status = $${params.length}::public.admin_refunds_status_enum`;
    }
  }
  if (filter.dateFrom) {
    params.push(filter.dateFrom);
    whereSql += ` AND COALESCE(r.processed_date, r.exit_date, (r.created_at AT TIME ZONE tz.tz)::date) >= $${params.length}::date`;
  }
  if (filter.dateTo) {
    params.push(filter.dateTo);
    whereSql += ` AND COALESCE(r.processed_date, r.exit_date, (r.created_at AT TIME ZONE tz.tz)::date) <= $${params.length}::date`;
  }
  if (filter.search) {
    params.push(`%${escapeRefundsLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (r.reason ILIKE $${idx} ESCAPE '\\' OR COALESCE(r.payment_method, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(b.name, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(
    `${TENANT_TZ_CTE} SELECT COUNT(*)::text AS total ${REFUND_FROM_JOINS}${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const rows = (await manager.query(
    `${TENANT_TZ_CTE} SELECT ${REFUND_SELECT_COLS} ${REFUND_FROM_JOINS}${whereSql}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams,
  )) as RefundSqlRow[];
  return { items: rows.map(mapRefundRow), total };
}

export async function verifyMemberAndOptionalLinks(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
  paymentId: string | null,
  securityDepositId: string | null,
): Promise<'OK' | 'MEMBER_NOT_FOUND' | 'PAYMENT_NOT_FOUND' | 'DEPOSIT_NOT_FOUND'> {
  const memberRows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  if (!memberRows[0]) return 'MEMBER_NOT_FOUND';

  if (paymentId) {
    const payRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_payments
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND id = $4::uuid AND status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED') AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, branchId, memberId, paymentId],
    )) as Array<{ id: string }>;
    if (!payRows[0]) return 'PAYMENT_NOT_FOUND';
  }

  if (securityDepositId) {
    const depRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_security_deposits
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND id = $4::uuid AND status::text = 'HELD' AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, branchId, memberId, securityDepositId],
    )) as Array<{ id: string }>;
    if (!depRows[0]) return 'DEPOSIT_NOT_FOUND';
  }
  return 'OK';
}

export async function lockRefundForUpdate(
  manager: EntityManager,
  libraryId: string,
  refundId: string,
  branchId?: string,
): Promise<RefundSqlRow | null> {
  const rows = (await manager.query(
    `SELECT r.id::text AS id, r.library_id::text AS library_id, r.branch_id::text AS branch_id,
            r.member_id::text AS member_id, r.payment_id::text AS payment_id,
            r.security_deposit_id::text AS security_deposit_id, r.exit_date,
            r.deposit_held_minor::text AS deposit_held_minor,
            r.deduction_amount_minor::text AS deduction_amount_minor,
            r.refund_amount_minor::text AS refund_amount_minor,
            r.currency, r.reason, r.payment_method, r.rejection_reason,
            r.processed_date, r.status::text AS status, r.processed_by, r.created_at
       FROM public.admin_refunds r
      WHERE r.library_id = $1::uuid
        AND r.id = $2::uuid
        AND ($3::uuid IS NULL OR r.branch_id = $3::uuid)
        AND r.deleted_at IS NULL
      FOR UPDATE OF r`,
    [libraryId, refundId, branchId ?? null],
  )) as RefundSqlRow[];
  return rows[0] ?? null;
}

/** Loads and locks member currency + standalone refund bounds without double-subtracting already-REFUNDED payments (FIN-01). */
export async function queryStandaloneRefundMemberBounds(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<{ currency?: string | null; total_paid_minor?: string; total_refunded_minor?: string } | null> {
  const memberBounds = (await manager.query(
    `SELECT m.currency,
            COALESCE((SELECT SUM(ap.amount_minor + COALESCE(ap.late_fee_minor, 0))
                        FROM public.admin_payments ap
                       WHERE ap.library_id = $1::uuid AND ap.branch_id = $2::uuid AND ap.member_id = $3::uuid
                         AND ap.currency = m.currency
                         AND ap.status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED') AND ap.deleted_at IS NULL), 0)::text AS total_paid_minor,
            COALESCE((SELECT SUM(ar.refund_amount_minor)
                        FROM public.admin_refunds ar
                       WHERE ar.library_id = $1::uuid AND ar.branch_id = $2::uuid AND ar.member_id = $3::uuid
                         AND ar.security_deposit_id IS NULL
                         AND ar.currency = m.currency
                         AND ar.status::text IN ('PENDING', 'REQUESTED', 'APPROVED', 'PROCESSED', 'DISBURSED')
                         AND ar.deleted_at IS NULL
                         AND (ar.payment_id IS NULL OR EXISTS (
                           SELECT 1 FROM public.admin_payments ap2
                            WHERE ap2.id = ar.payment_id AND ap2.library_id = $1::uuid
                              AND ap2.status::text IN ('PAID', 'COMPLETED', 'PARTIALLY_REFUNDED') AND ap2.deleted_at IS NULL
                         ))), 0)::text AS total_refunded_minor
       FROM public.admin_members m
      WHERE m.library_id = $1::uuid AND m.branch_id = $2::uuid AND m.id = $3::uuid AND m.deleted_at IS NULL
      LIMIT 1 FOR UPDATE`,
    [libraryId, branchId, memberId],
  )) as Array<{ currency?: string | null; total_paid_minor?: string; total_refunded_minor?: string }>;
  return memberBounds[0] ?? null;
}
