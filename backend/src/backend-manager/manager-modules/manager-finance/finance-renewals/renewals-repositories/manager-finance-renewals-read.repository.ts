// RESPONSIBILITY: Read-only parameterized SQL queries for renewals list, branch check, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceRenewalsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_RENEWALS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsMapper } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals.mapper.js';
import {
  buildRenewalSelectSql,
  RENEWAL_JOINS_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceRenewalRowDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';
import type {
  ManagerRenewalSqlRow,
  ManagerRenewalsListFilters,
} from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-types/manager-finance-renewals.types.js';

@Injectable()
export class ManagerFinanceRenewalsReadRepository {
  /** Verifies that a branch belongs to the tenant library and is active. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Resolves tenant business date in library timezone instead of server CURRENT_DATE. */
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

  private buildWhere(libraryId: string, filters: ManagerRenewalsListFilters): { where: string; params: unknown[] } {
    const params: unknown[] = [libraryId, filters.businessDate];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.expiry_date IS NOT NULL`;
    if (filters.filter === 'expired') {
      where += ` AND m.expiry_date < $2::date`;
    } else if (filters.filter === 'expiring_7') {
      where += ` AND m.expiry_date <= ($2::date + 7)`;
    } else if (filters.filter === 'expiring_15') {
      where += ` AND m.expiry_date <= ($2::date + 15)`;
    } else {
      params.push(filters.daysAhead);
      where += ` AND m.expiry_date <= ($2::date + $${params.length}::int)`;
    }
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND (m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }
    return { where, params };
  }

  /** Lists expiring and overdue memberships with COUNT(*), BigInt text casts, branch joins, and tie-breaker. */
  async listRenewals(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerRenewalsListFilters,
  ): Promise<{ items: ManagerFinanceRenewalRowDomain[]; total: number; page: number; limit: number }> {
    const { where, params } = this.buildWhere(libraryId, filters);
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_RENEWALS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_members m WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${buildRenewalSelectSql('$2')} ${RENEWAL_JOINS_SQL}
        WHERE ${where}
        ORDER BY m.expiry_date ASC, m.name ASC, m.id ASC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerRenewalSqlRow[];

    return {
      items: rows.map((row) => ManagerFinanceRenewalsMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }
}
