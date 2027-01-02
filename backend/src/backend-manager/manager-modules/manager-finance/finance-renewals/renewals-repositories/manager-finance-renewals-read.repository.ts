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
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.expiry_date IS NOT NULL AND m.status::text <> 'BLOCKED'`;
    if (filters.filter === 'expired') {
      where += ` AND (m.expiry_date < $2::date OR m.status::text = 'EXPIRED')`;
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
    if (filters.shift) {
      const shiftTokens = filters.shift.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (shiftTokens.length > 0) {
        params.push(shiftTokens);
        const idx = params.length;
        where += ` AND (LOWER(COALESCE(sh.name, '')) = ANY($${idx}::text[]) OR EXISTS (
          SELECT 1 FROM public.admin_shifts sh_f
           WHERE sh_f.library_id = m.library_id AND sh_f.branch_id = m.branch_id AND sh_f.deleted_at IS NULL
             AND sh_f.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[]))
             AND LOWER(sh_f.name) = ANY($${idx}::text[])
        ))`;
      }
    }
    if (filters.plan) {
      const escapedPlan = filters.plan.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escapedPlan}%`);
      where += ` AND COALESCE(p.name, 'Standard') ILIKE $${params.length} ESCAPE '\\'`;
    }
    if (filters.due === 'due_only') {
      where += ` AND COALESCE(m.due_fee_minor, p.price_minor, 0) > 0`;
    }
    if (filters.dateFrom) {
      params.push(filters.dateFrom);
      where += ` AND m.expiry_date >= $${params.length}::date`;
    }
    if (filters.dateTo) {
      params.push(filters.dateTo);
      where += ` AND m.expiry_date <= $${params.length}::date`;
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\')`;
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
      `SELECT COUNT(*)::int AS total ${RENEWAL_JOINS_SQL} WHERE ${where}`,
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

  /** Fetches the remaining open balance of a single fine inside tenant/branch scope. */
  async getLinkedFineSummary(
    manager: EntityManager,
    libraryId: string,
    fineId: string,
    branchId?: string,
  ): Promise<{ id: string; fineType: string; remainingMinor: number; currency: string; status: string } | null> {
    const params: unknown[] = [libraryId, fineId];
    const branchSql = branchId ? ` AND branch_id = $3::uuid` : '';
    if (branchId) params.push(branchId);
    const rows = (await manager.query(
      `SELECT id::text AS id, fine_type AS "fineType", currency, status::text AS status,
              GREATEST(0, COALESCE(amount_minor, 0) - COALESCE(waived_minor, 0) - COALESCE(paid_minor, 0))::bigint::text AS "remainingMinorText"
         FROM public.manager_fines
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL${branchSql}
        LIMIT 1`,
      params,
    )) as Array<{ id: string; fineType: string; currency: string; status: string; remainingMinorText: string }>;
    const row = rows[0];
    if (!row) return null;
    const remBig = BigInt(row.remainingMinorText || '0');
    const remainingMinor = remBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(remBig);
    return { id: row.id, fineType: row.fineType, remainingMinor, currency: row.currency || 'INR', status: row.status };
  }

  /** Lists active membership plans inside tenant scope for the renewal checkout selector (with shift binding metadata). */
  async listAvailablePlans(
    manager: EntityManager,
    libraryId: string,
  ): Promise<Array<{
    id: string;
    name: string;
    durationDays: number;
    priceMinor: number;
    comparePriceMinor: number | null;
    applicableShiftIds: string[];
    shiftSelectionMode: string;
    currency: string;
  }>> {
    const rows = (await manager.query(
      `SELECT id::text AS id, name, COALESCE(duration_days, 30)::int AS "durationDays",
              COALESCE(price_minor, 0)::bigint::text AS "priceMinorText",
              compare_price_minor::bigint::text AS "comparePriceMinorText",
              applicable_shift_ids AS "applicableShiftIds",
              COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS "shiftSelectionMode",
              currency
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid
          AND status = 'ACTIVE'::public.admin_membership_plans_status_enum
          AND deleted_at IS NULL
        ORDER BY duration_days ASC, name ASC, id ASC
        LIMIT 100`,
      [libraryId],
    )) as Array<{
      id: string;
      name: string;
      durationDays: number;
      priceMinorText: string;
      comparePriceMinorText: string | null;
      applicableShiftIds: unknown;
      shiftSelectionMode: string;
      currency: string;
    }>;
    return rows.map((r) => {
      const pBig = BigInt(r.priceMinorText || '0');
      const priceMinor = pBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(pBig);
      const cmpBig = r.comparePriceMinorText ? BigInt(r.comparePriceMinorText) : null;
      const comparePriceMinor = cmpBig !== null && cmpBig > 0n
        ? (cmpBig > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(cmpBig))
        : null;
      const applicableShiftIds = Array.isArray(r.applicableShiftIds)
        ? r.applicableShiftIds.map((x) => String(x).trim()).filter(Boolean)
        : [];
      return {
        id: r.id,
        name: r.name,
        durationDays: r.durationDays,
        priceMinor,
        comparePriceMinor,
        applicableShiftIds,
        shiftSelectionMode: r.shiftSelectionMode || 'ALL_SHIFTS',
        currency: r.currency || 'INR',
      };
    });
  }
}
