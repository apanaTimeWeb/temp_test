// RESPONSIBILITY: Read-only parameterized SQL queries for manager fines listing, detail lookup, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceFinesPaymentsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_FINES_PAYMENTS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-constants/manager-finance-fines-payments.constants.js';
import {
  ManagerFinanceFinesPaymentsForbiddenException,
  ManagerFinanceFinesPaymentsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-exceptions/manager-finance-fines-payments.exceptions.js';
import { ManagerFinanceFinesPaymentsMapper } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments.mapper.js';
import {
  FINE_JOINS_SQL,
  FINE_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceFineDomain } from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-domain/manager-finance-fines-payments.domain.js';
import type {
  ManagerFinesActorContext,
  ManagerFinesListFilters,
  ManagerFineSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-types/manager-finance-fines-payments.types.js';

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
      where += ` AND f.status = $${params.length}::public.manager_fines_status_enum`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length} OR COALESCE(p.receipt_number, '') ILIKE $${params.length})`;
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
}
