// RESPONSIBILITY: Read-only parameterized SQL queries for security deposits list, detail, and tenant business date.
// FLOW: service | write repo -> ManagerFinanceSecurityDepositsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SECURITY_DEPOSITS_LIMITS } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-constants/manager-finance-security-deposits.constants.js';
import {
  ManagerFinanceSecurityDepositsConflictException,
  ManagerFinanceSecurityDepositsForbiddenException,
  ManagerFinanceSecurityDepositsNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-exceptions/manager-finance-security-deposits.exceptions.js';
import { ManagerFinanceSecurityDepositsMapper } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-mappers/manager-finance-security-deposits.mapper.js';
import {
  DEPOSIT_JOINS_SQL,
  DEPOSIT_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerFinanceSecurityDepositDomain } from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-domain/manager-finance-security-deposits.domain.js';
import type {
  ManagerDepositActorContext,
  ManagerDepositListFilters,
  ManagerDepositLockedRow,
  ManagerDepositMemberOption,
  ManagerDepositSqlRow,
} from '@/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-types/manager-finance-security-deposits.types.js';

@Injectable()
export class ManagerFinanceSecurityDepositsReadRepository {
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

  /** Lists security deposits using live PG status enum cast, BigInt text casts, COUNT(*), and tie-breaker. */
  async listDeposits(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerDepositListFilters,
  ): Promise<{ items: ManagerFinanceSecurityDepositDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `d.library_id = $1::uuid AND d.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND d.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND d.status = $${params.length}::public.admin_security_deposits_status_enum`;
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\' OR COALESCE(d.seat_code, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_SECURITY_DEPOSITS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${DEPOSIT_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${DEPOSIT_SELECT_SQL} ${DEPOSIT_JOINS_SQL}
        WHERE ${where}
        ORDER BY d.created_at DESC, d.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerDepositSqlRow[];

    return {
      items: rows.map((row) => ManagerFinanceSecurityDepositsMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /** Lists active branch-scoped members for the standalone Collect Deposit picker. */
  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    search: string | undefined,
    branchId: string | undefined,
  ): Promise<ManagerDepositMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text <> 'BLOCKED'`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (search?.trim()) {
      const escaped = search.trim().replace(/[%_\\]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\')`;
    }
    const rows = (await manager.query(
      `SELECT m.id::text AS id, COALESCE(m.member_code, '') AS "smartId", m.name,
              st.seat_code AS "seatCode", COALESCE(m.currency, 'INR') AS currency
         FROM public.admin_members m
         LEFT JOIN public.admin_seats st
           ON st.id = m.seat_id AND st.library_id = m.library_id AND st.branch_id = m.branch_id AND st.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC, m.id ASC
        LIMIT 50`,
      params,
    )) as ManagerDepositMemberOption[];
    return rows;
  }

  /** Fetches a single security deposit within tenant and branch scope. */
  async getById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerDepositActorContext = {},
  ): Promise<ManagerFinanceSecurityDepositDomain> {
    const rows = (await manager.query(
      `SELECT ${DEPOSIT_SELECT_SQL} ${DEPOSIT_JOINS_SQL}
        WHERE d.library_id = $1::uuid AND d.id = $2::uuid AND d.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id],
    )) as ManagerDepositSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    if (actor.actorBranchId && row.branchId !== actor.actorBranchId) {
      throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
    }
    return ManagerFinanceSecurityDepositsMapper.toDomain(row);
  }

  /** Locks an open HELD deposit for atomic write updates within tenant/branch scope. */
  async lockOpenDeposit(manager: EntityManager, libraryId: string, id: string, actor: ManagerDepositActorContext): Promise<ManagerDepositLockedRow> {
    const rows = (await manager.query(
      `SELECT id, branch_id, member_id, COALESCE(deposit_amount_minor, 0)::bigint::text AS deposit_amount_minor_text,
              COALESCE(deduction_amount_minor, 0)::bigint::text AS deduction_amount_minor_text, currency, status::text AS status
         FROM public.admin_security_deposits WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL FOR UPDATE`,
      [libraryId, id],
    )) as ManagerDepositLockedRow[];
    const dep = rows[0];
    if (!dep) throw new ManagerFinanceSecurityDepositsNotFoundException('Security deposit record not found');
    if (actor.actorBranchId && dep.branch_id !== actor.actorBranchId) throw new ManagerFinanceSecurityDepositsForbiddenException('Cross-branch access denied');
    if (dep.status === 'REFUNDED' || dep.status === 'FORFEITED') throw new ManagerFinanceSecurityDepositsConflictException(`Deposit is already ${dep.status}`);
    return dep;
  }
}
