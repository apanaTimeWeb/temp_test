// RESPONSIBILITY: Read-only parameterized SQL queries for manager fines listing, detail lookup, paginated ledger, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceFinesPaymentsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_FINES_PAYMENTS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import {
  fineMinorToSafeNumber,
  ManagerFinanceFinesPaymentsMapper,
  parseSafeFineMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments.mapper.js';
import {
  FINE_JOINS_SQL,
  FINE_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-audit.helper.js';
import { appendFineHorizonSql } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-kpi.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  ManagerFinesActorContext,
  ManagerFinesListFilters,
  ManagerFineSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

export interface ManagerPaymentLedgerRow {
  id: string;
  receiptNumber: string;
  txnId: string | null;
  memberName: string;
  smartId: string | null;
  phone: string | null;
  email: string | null;
  amountMinor: number;
  lateFeeMinor: number;
  currency: string;
  mode: string;
  status: string;
  paymentDate: string;
  receivedBy: string | null;
  remark: string | null;
}

@Injectable()
export class ManagerFinanceFinesPaymentsReadRepository {
  /** Verifies that a branch belongs to the tenant library and is active. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Resolves tenant business date in library timezone. */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  /** Lists active branch-scoped member options for issuing a manual fine. */
  async listMemberCandidates(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    search?: string,
  ): Promise<Array<{ id: string; name: string; smartId: string; status: string }>> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL AND status::text <> 'BLOCKED'`;
    if (branchId) {
      params.push(branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (search?.trim()) {
      const escaped = search.trim().replaceAll(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(member_code, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const rows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(member_code, '') AS "smartId", status::text AS status
         FROM public.admin_members
        WHERE ${where}
        ORDER BY name ASC, id ASC
        LIMIT 200`,
      params,
    )) as Array<{ id: string; name: string; smartId: string; status: string }>;
    return rows;
  }

  /** Lists fines with branch-scoped joins, BigInt text casts, COUNT(*), and deterministic tie-breaker. */
  async listFines(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerFinesListFilters,
  ): Promise<{ items: ManagerFinanceFineDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `f.library_id = $1::uuid AND f.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND f.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND f.status::text = $${params.length}::text`;
    }
    if (filters.fineType) {
      params.push(filters.fineType);
      where += ` AND f.fine_type::text = $${params.length}::text`;
    }
    if (filters.timeHorizon && filters.timeHorizon !== 'all' && filters.businessDate) {
      const dateExpr = filters.status === 'PAID'
        ? 'COALESCE(f.paid_at::date, f.due_date)'
        : "CASE WHEN f.status::text = 'PAID' THEN COALESCE(f.paid_at::date, f.due_date) ELSE f.due_date END";
      where += appendFineHorizonSql(dateExpr, params, {
        timeHorizon: filters.timeHorizon,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        businessDate: filters.businessDate,
      });
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\' OR COALESCE(p.receipt_number, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${FINE_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${FINE_SELECT_SQL} ${FINE_JOINS_SQL}
        WHERE ${where}
        ORDER BY f.created_at DESC, f.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerFineSqlRow[];

    return {
      items: rows.map((row) => ManagerFinanceFinesPaymentsMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /** Fetches a single fine by ID within tenant and branch scope. */
  async getFineById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerFinesActorContext = {},
  ): Promise<ManagerFinanceFineDomain> {
    const rows = (await manager.query(
      `SELECT ${FINE_SELECT_SQL} ${FINE_JOINS_SQL}
        WHERE f.library_id = $1::uuid AND f.id = $2::uuid AND f.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerFineSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinanceFinesPaymentsNotFoundException('Fine record not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinanceFinesPaymentsForbiddenException('Cross-branch access denied');
    }
    return ManagerFinanceFinesPaymentsMapper.toDomain(row);
  }

  /** Lists paginated admin_payments receipts with branch-scoped member join, currency, email, and safe BigInt math. */
  async listPaymentsLedger(
    manager: EntityManager,
    libraryId: string,
    filters: {
      readonly branchId?: string;
      readonly search?: string;
      readonly timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
      readonly fromDate?: string;
      readonly toDate?: string;
      readonly businessDate?: string;
      readonly page?: number;
      readonly limit?: number;
    },
  ): Promise<{ items: ManagerPaymentLedgerRow[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (filters.timeHorizon && filters.timeHorizon !== 'all' && filters.businessDate) {
      where += appendFineHorizonSql('p.payment_date', params, {
        timeHorizon: filters.timeHorizon,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        businessDate: filters.businessDate,
      });
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (COALESCE(p.receipt_number, '') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_FINES_PAYMENTS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 50));
    const joins = `
      FROM public.admin_payments p
      LEFT JOIN public.admin_members m
        ON m.id = p.member_id AND m.library_id = p.library_id AND m.branch_id = p.branch_id AND m.deleted_at IS NULL`;

    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total ${joins} WHERE ${where}`, params)) as Array<{ total: number | string }>;
    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT p.id::text AS id, COALESCE(p.receipt_number, p.id::text) AS "receiptNumber", p.txn_id AS "txnId",
              COALESCE(m.name, 'Member') AS "memberName", m.member_code AS "smartId", m.phone, m.email,
              COALESCE(p.amount_minor, 0)::bigint::text AS "amountMinorText",
              COALESCE(p.late_fee_minor, 0)::bigint::text AS "lateFeeMinorText",
              COALESCE(p.currency, 'INR') AS currency,
              p.mode::text AS mode, p.status::text AS status, p.payment_date::text AS "paymentDate",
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
                (SELECT NULLIF(BTRIM(u.email), '') FROM public.users u
                  WHERE u.deleted_at IS NULL AND p.received_by ~* '^[0-9a-f-]{36}$'
                    AND u.id::text = p.received_by
                  LIMIT 1),
                p.received_by
              ) AS "receivedBy", p.remark
        ${joins}
        WHERE ${where}
        ORDER BY p.payment_date DESC, p.created_at DESC, p.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as Array<{ id: string; receiptNumber: string; txnId: string | null; memberName: string; smartId: string | null; phone: string | null; email: string | null; amountMinorText: string; lateFeeMinorText: string; currency: string; mode: string; status: string; paymentDate: string; receivedBy: string | null; remark: string | null }>;

    return {
      items: rows.map((r) => ({
        id: r.id, receiptNumber: r.receiptNumber, txnId: r.txnId, memberName: r.memberName, smartId: r.smartId,
        phone: r.phone, email: r.email,
        amountMinor: fineMinorToSafeNumber(parseSafeFineMinor(r.amountMinorText, 'amountMinor'), 'amountMinor'),
        lateFeeMinor: fineMinorToSafeNumber(parseSafeFineMinor(r.lateFeeMinorText, 'lateFeeMinor'), 'lateFeeMinor'),
        currency: r.currency || 'INR',
        mode: r.mode, status: r.status, paymentDate: r.paymentDate, receivedBy: r.receivedBy, remark: r.remark,
      })),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }
}
