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
            p.mode, p.txn_id,
            COALESCE(
              (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
                WHERE st.library_id = p.library_id AND st.deleted_at IS NULL
                  AND p.received_by ~* '^[0-9a-f-]{36}$'
                  AND (st.id::text = p.received_by OR st.master_user_id::text = p.received_by)
                LIMIT 1),
              (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u
                WHERE u.deleted_at IS NULL AND p.received_by ~* '^[0-9a-f-]{36}$'
                  AND u.id::text = p.received_by
                LIMIT 1),
              p.received_by
            ) AS received_by,
            p.status, p.remark,
            p.plan_name, p.shift_name, p.period_start::text AS period_start, p.period_end::text AS period_end,
            p.created_at${fromJoinSql}${whereSql}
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

export async function findActorDisplayNameById(
  manager: EntityManager,
  actorId: string,
): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(display_name), ''), NULLIF(BTRIM(email), ''), 'Administrator') AS display_name
       FROM public.users
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [actorId],
  )) as Array<{ display_name?: string }>;
  return String(rows[0]?.display_name ?? '').trim() || 'Administrator';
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

export interface AdminFineWaiverOverviewRow {
  readonly id: string;
  readonly memberId: string;
  readonly memberName: string;
  readonly smartId: string | null;
  readonly branchName: string | null;
  readonly fineType: string;
  readonly amountMinor: string;
  readonly waivedMinor: string;
  readonly waiveReason: string | null;
  readonly status: string;
  readonly dueDate: string;
  readonly paidAt: string | null;
}

export async function queryManagerFinesAndWaivers(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
  limit = 100,
): Promise<AdminFineWaiverOverviewRow[]> {
  const params: unknown[] = [libraryId];
  let whereSql = ` WHERE f.library_id = $1::uuid AND f.deleted_at IS NULL`;
  if (branchId) {
    params.push(branchId);
    whereSql += ` AND f.branch_id = $${params.length}::uuid`;
  }
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  params.push(safeLimit);
  return (await manager.query(
    `SELECT f.id::text AS id, f.member_id::text AS "memberId",
            COALESCE(m.name, 'Member') AS "memberName", m.member_code AS "smartId",
            b.name AS "branchName", f.fine_type::text AS "fineType",
            COALESCE(f.amount_minor, 0)::bigint::text AS "amountMinor",
            COALESCE(f.waived_minor, 0)::bigint::text AS "waivedMinor",
            f.waive_reason AS "waiveReason", f.status::text AS status,
            f.due_date::text AS "dueDate", f.paid_at::text AS "paidAt"
       FROM public.manager_fines f
       LEFT JOIN public.admin_members m ON m.id = f.member_id AND m.library_id = f.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.branches b ON b.id = f.branch_id AND b.library_id = f.library_id AND b.deleted_at IS NULL
      ${whereSql}
      ORDER BY f.updated_at DESC, f.id DESC
      LIMIT $${params.length}::int`,
    params,
  )) as AdminFineWaiverOverviewRow[];
}

export interface AdminPaymentMemberOptionRow { readonly id: string; readonly name: string; readonly smartId: string | null; readonly phone: string | null; readonly branchId: string; }

export async function queryPaymentMemberOptions(manager: EntityManager, libraryId: string, branchId?: string, search?: string): Promise<AdminPaymentMemberOptionRow[]> {
  const params: unknown[] = [libraryId];
  let where = `WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text IN ('ACTIVE', 'PENDING', 'SUSPENDED', 'EXPIRED')`;
  if (branchId) { params.push(branchId); where += ` AND branch_id = $${params.length}::uuid`; }
  if (search?.trim()) {
    params.push(`%${escapePaymentsLikePattern(search.trim())}%`);
    const i = params.length;
    where += ` AND (name ILIKE $${i} ESCAPE '\\' OR COALESCE(member_code, '') ILIKE $${i} ESCAPE '\\' OR COALESCE(phone, '') ILIKE $${i} ESCAPE '\\')`;
  }
  return (await manager.query(`SELECT id::text AS id, name, member_code AS "smartId", phone, branch_id::text AS "branchId" FROM public.admin_members ${where} ORDER BY name ASC, id ASC LIMIT 200`, params)) as AdminPaymentMemberOptionRow[];
}
