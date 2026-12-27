// RESPONSIBILITY: Read-only parameterized SQL queries for payment promises, candidates, detail, and tenant date.
// FLOW: service | write repo -> ManagerFinancePaymentPromisesReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_PAYMENT_PROMISES_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-constants/manager-finance-payment-promises.constants.js';
import {
  ManagerFinancePaymentPromisesForbiddenException,
  ManagerFinancePaymentPromisesNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-exceptions/manager-finance-payment-promises.exceptions.js';
import { ManagerFinancePaymentPromisesMapper } from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-mappers/manager-finance-payment-promises.mapper.js';
import {
  buildPtpSelectSql,
  PTP_JOINS_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerFinancePaymentPromiseCandidateDomain,
  ManagerFinancePaymentPromiseDomain,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-domain/manager-finance-payment-promises.domain.js';
import type {
  ManagerPtpActorContext,
  ManagerPtpCandidateSqlRow,
  ManagerPtpListFilters,
  ManagerPtpSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-types/manager-finance-payment-promises.types.js';

@Injectable()
export class ManagerFinancePaymentPromisesReadRepository {
  /** Verifies that a branch belongs to the tenant library and is active. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Resolves tenant business date using the library timezone instead of server CURRENT_DATE. */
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

  private buildWhere(filters: ManagerPtpListFilters, libraryId: string): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId];
    let where = `p.library_id = $1::uuid AND p.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND p.branch_id = $${params.length}::uuid`;
    }
    if (filters.status === 'OVERDUE') {
      params.push(filters.businessDate);
      where += ` AND ((p.status::text = 'PENDING' AND p.expected_date < $${params.length}::date) OR p.status::text = 'OVERDUE')`;
    } else if (filters.status === 'PENDING') {
      params.push(filters.businessDate);
      where += ` AND p.status::text = 'PENDING' AND p.expected_date >= $${params.length}::date`;
    } else if (filters.status) {
      params.push(filters.status);
      where += ` AND p.status = $${params.length}::public.manager_payment_promises_status_enum`;
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\')`;
    }
    return { where, params };
  }

  /** Lists payment promises with branch-scoped joins, BigInt text casts, COUNT(*), and deterministic tie-breaker. */
  async listPromises(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerPtpListFilters,
  ): Promise<{ items: ManagerFinancePaymentPromiseDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(filters, libraryId);
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_PAYMENT_PROMISES_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${PTP_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const dateIdx = params.length + 1;
    const limitIdx = params.length + 2;
    const offsetIdx = params.length + 3;
    const rowParams = [...params, filters.businessDate, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${buildPtpSelectSql(`$${dateIdx}`)} ${PTP_JOINS_SQL}
        WHERE ${where}
        ORDER BY p.expected_date ASC, p.created_at DESC, p.id ASC
        LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`,
      rowParams,
    )) as ManagerPtpSqlRow[];

    return {
      items: rows.map((row) => ManagerFinancePaymentPromisesMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /** Lists branch-scoped member candidates eligible for a payment promise (active, non-expired, due > 0). */
  async listMemberCandidates(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    search?: string,
  ): Promise<ManagerFinancePaymentPromiseCandidateDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text NOT IN ('BLOCKED', 'EXPIRED') AND COALESCE(m.due_fee_minor, 0) > 0`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (search) {
      const escaped = search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\')`;
    }
    const rows = (await manager.query(
      `SELECT m.id, m.member_code AS "smartId", m.name, m.phone,
              COALESCE(s.seat_code, 'Unassigned') AS seat,
              COALESCE(m.status::text, 'ACTIVE') AS status,
              COALESCE(m.due_fee_minor, 0)::bigint::text AS "dueFeeMinorText"
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE ${where}
        ORDER BY COALESCE(m.due_fee_minor, 0) DESC, m.name ASC, m.id ASC
        LIMIT ${MANAGER_PAYMENT_PROMISES_LIMITS.CANDIDATES_LIMIT_MAX}`,
      params,
    )) as ManagerPtpCandidateSqlRow[];
    return rows.map((row) => ManagerFinancePaymentPromisesMapper.toCandidateDomain(row));
  }

  /** Fetches a single payment promise by ID within tenant and branch scope. */
  async getById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    businessDate: string,
    actor: ManagerPtpActorContext = {},
  ): Promise<ManagerFinancePaymentPromiseDomain> {
    const rows = (await manager.query(
      `SELECT ${buildPtpSelectSql('$3')} ${PTP_JOINS_SQL}
        WHERE p.library_id = $1::uuid AND p.id = $2::uuid AND p.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id, businessDate],
    )) as ManagerPtpSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinancePaymentPromisesNotFoundException('Payment promise not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinancePaymentPromisesForbiddenException('Cross-branch access denied');
    }
    return ManagerFinancePaymentPromisesMapper.toDomain(row);
  }
}
