// RESPONSIBILITY: Parameterized read SQL queries for public.admin_payments.
// FLOW: AdminFinancePaymentsRepository -> read.repository.ts -> PostgreSQL

import {
  AdminFinancePaymentsMapper,
  escapePaymentsLikePattern,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-mappers/admin-finance-payments.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminFinancePaymentDomain } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain.js';
import type { AdminPaymentDbRow } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types.js';

export async function queryPaymentsByLibraryId(
  manager: EntityManager,
  mapper: AdminFinancePaymentsMapper,
  libraryId: string,
  branchId?: string,
  status?: string,
  mode?: string,
  page = 1,
  limit = 25,
  search?: string,
): Promise<{ items: AdminFinancePaymentDomain[]; total: number }> {
  const params: unknown[] = [libraryId];
  let whereSql = ` WHERE p.library_id = $1::uuid AND p.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    whereSql += ` AND p.branch_id = $${params.length}::uuid`;
  }
  if (status) {
    params.push(status);
    whereSql += ` AND p.status = $${params.length}::public.admin_payments_status_enum`;
  }
  if (mode) {
    params.push(mode);
    whereSql += ` AND p.mode = $${params.length}::public.admin_payments_mode_enum`;
  }
  if (search) {
    params.push(`%${escapePaymentsLikePattern(search)}%`);
    const idx = params.length;
    whereSql += ` AND (p.receipt_number ILIKE $${idx} ESCAPE '\\' OR COALESCE(p.txn_id, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(p.remark, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const fromJoinSql = `
     FROM public.admin_payments p
     LEFT JOIN public.admin_members m ON m.id = p.member_id AND m.library_id = p.library_id AND m.deleted_at IS NULL
     LEFT JOIN public.branches b ON b.id = p.branch_id AND b.library_id = p.library_id AND b.deleted_at IS NULL`;

  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total${fromJoinSql}${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];
  const limitIdx = dataParams.length - 1;
  const offsetIdx = dataParams.length;

  const rows = (await manager.query(
    `SELECT p.id::text AS id, p.library_id::text AS library_id, p.branch_id::text AS branch_id, p.receipt_number,
            p.member_id::text AS member_id, m.name AS student_name, m.member_code AS smart_id,
            m.phone AS student_phone, m.email AS student_email, b.name AS branch_name,
            p.coupon_id::text AS coupon_id, p.payment_date::text AS payment_date,
            p.amount_minor::text AS amount_minor, p.late_fee_minor::text AS late_fee_minor, p.currency,
            p.mode, p.txn_id, p.received_by, p.status, p.remark, p.created_at${fromJoinSql}${whereSql}
     ORDER BY p.payment_date DESC, p.created_at DESC, p.id DESC
     LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
    dataParams,
  )) as AdminPaymentDbRow[];
  return { items: rows.map((r) => mapper.toDomain(r)), total };
}

export async function memberExistsForBranch(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  memberId: string,
): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId, memberId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function findPaymentStatus(
  manager: EntityManager,
  libraryId: string,
  paymentId: string,
  branchId?: string,
): Promise<string | null> {
  const rows = (await manager.query(
    `SELECT status::text AS status FROM public.admin_payments
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL LIMIT 1`,
    [libraryId, paymentId, branchId ?? null],
  )) as Array<{ status: string }>;
  return rows[0]?.status ?? null;
}
