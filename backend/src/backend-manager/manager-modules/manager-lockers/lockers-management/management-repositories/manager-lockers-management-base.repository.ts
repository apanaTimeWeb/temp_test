// RESPONSIBILITY: Read-only SQL base repository for lockers matrix, detail, member options, and tenant date.
// FLOW: ManagerLockersManagementRepository -> ManagerLockersManagementRepositoryBase -> PostgreSQL

import { MANAGER_LOCKERS_LIMITS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementForbiddenException,
  ManagerLockersManagementNotFoundException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import {
  ManagerLockersManagementMapper,
  parseSafeLockerMinor,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management.mapper.js';
import {
  LOCKER_JOINS_SQL,
  LOCKER_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type {
  ManagerLockerActorContext,
  ManagerLockerListFilters,
  ManagerLockerMemberOption,
  ManagerLockerPolicy,
  ManagerLockerSqlRow,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

export abstract class ManagerLockersManagementRepositoryBase {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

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

  async listLockers(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerLockerListFilters,
  ): Promise<{ items: ManagerLockerItemDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `l.library_id = $1::uuid AND l.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND l.status = $${params.length}::public.admin_lockers_status_enum`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_LOCKERS_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_lockers l WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${LOCKER_SELECT_SQL} ${LOCKER_JOINS_SQL}
        WHERE ${where}
        ORDER BY l.locker_code ASC, l.id ASC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerLockerSqlRow[];

    return { items: rows.map((r) => ManagerLockersManagementMapper.toDomain(r)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  protected async getById(
    manager: EntityManager,
    libraryId: string,
    lockerId: string,
    actor: ManagerLockerActorContext = {},
  ): Promise<ManagerLockerItemDomain> {
    const rows = (await manager.query(
      `SELECT ${LOCKER_SELECT_SQL} ${LOCKER_JOINS_SQL}
        WHERE l.library_id = $1::uuid AND l.id = $2::uuid AND l.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, lockerId],
    )) as ManagerLockerSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerLockersManagementNotFoundException('Locker not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerLockersManagementForbiddenException('Cross-branch access denied');
    }
    return ManagerLockersManagementMapper.toDomain(row);
  }

  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerLockerMemberOption[]> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND m.branch_id = $2::uuid' : '';
    return (await manager.query(
      `SELECT m.id, m.member_code AS "smartId", m.name,
              COALESCE(m.department, 'General') AS exam,
              COALESCE(sh.name, 'Active Plan') AS plan,
              m.locker_id AS "lockerId"
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL
          AND m.status = 'ACTIVE'::public.admin_members_status_enum
          AND m.locker_id IS NULL${branchClause}
        ORDER BY m.name ASC, m.id ASC
        LIMIT ${MANAGER_LOCKERS_LIMITS.MEMBER_OPTIONS_LIMIT}`,
      params,
    )) as ManagerLockerMemberOption[];
  }

  async getLockerPolicy(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerLockerPolicy | null> {
    const rows = (await manager.query(
      `SELECT id, branch_id,
              monthly_rent_minor::bigint::text AS monthly_rent_minor_text,
              security_deposit_minor::bigint::text AS security_deposit_minor_text,
              lost_key_fee_minor::bigint::text AS lost_key_fee_minor_text,
              late_fee_per_day_minor::bigint::text AS late_fee_per_day_minor_text,
              currency
         FROM public.admin_locker_policies
        WHERE library_id = $1::uuid
          AND deleted_at IS NULL
          AND (branch_id = $2::uuid OR branch_id IS NULL)
        ORDER BY CASE WHEN branch_id = $2::uuid THEN 0 ELSE 1 END ASC
        LIMIT 1`,
      [libraryId, branchId ?? null],
    )) as Array<{
      id: string;
      branch_id: string | null;
      monthly_rent_minor_text: string;
      security_deposit_minor_text: string;
      lost_key_fee_minor_text: string;
      late_fee_per_day_minor_text: string;
      currency: string;
    }>;
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      branchId: row.branch_id,
      source: row.branch_id ? 'branch' : 'library',
      monthlyRentMinor: Number(parseSafeLockerMinor(row.monthly_rent_minor_text, 'monthly_rent_minor')),
      securityDepositMinor: Number(parseSafeLockerMinor(row.security_deposit_minor_text, 'security_deposit_minor')),
      lostKeyFeeMinor: Number(parseSafeLockerMinor(row.lost_key_fee_minor_text, 'lost_key_fee_minor')),
      lateFeePerDayMinor: Number(parseSafeLockerMinor(row.late_fee_per_day_minor_text, 'late_fee_per_day_minor')),
      currency: row.currency || 'INR',
    };
  }
}
