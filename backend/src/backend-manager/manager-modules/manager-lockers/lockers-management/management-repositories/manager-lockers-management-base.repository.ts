// RESPONSIBILITY: Read-only SQL base repository with canonical locker pricing resolver & escaped member search.
// FLOW: ManagerLockersManagementRepository -> ManagerLockersManagementRepositoryBase -> PostgreSQL

import { MANAGER_LOCKERS_LIMITS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  ManagerLockersManagementForbiddenException,
  ManagerLockersManagementNotFoundException,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-exceptions/manager-lockers-management.exceptions.js';
import { ManagerLockersManagementMapper } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-mappers/manager-lockers-management.mapper.js';
import {
  LOCKER_JOINS_SQL,
  LOCKER_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-audit.helper.js';
import { resolveCanonicalLockerPolicy } from '@/core/utils/locker-pricing.utils.js';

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

    const countRows = (await manager.query(`SELECT COUNT(*)::int AS total FROM public.admin_lockers l WHERE ${where}`, params)) as Array<{ total: number | string }>;
    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${LOCKER_SELECT_SQL} ${LOCKER_JOINS_SQL}
        WHERE ${where}
        ORDER BY
          CASE WHEN l.locker_code ~ '[0-9]+$' THEN REGEXP_REPLACE(l.locker_code, '[0-9]+$', '') ELSE l.locker_code END ASC,
          CASE WHEN l.locker_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(l.locker_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST,
          l.locker_code ASC, l.id ASC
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
    search?: string,
  ): Promise<ManagerLockerMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.locker_id IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const clean = search?.trim();
    if (clean) {
      const escaped = clean.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
      params.push(`%${escaped}%`);
      const idx = params.length;
      where += ` AND (LOWER(m.name) LIKE LOWER($${idx}) ESCAPE '\\' OR LOWER(COALESCE(m.member_code, '')) LIKE LOWER($${idx}) ESCAPE '\\')`;
    }
    return (await manager.query(
      `SELECT m.id, COALESCE(m.member_code, '') AS "smartId", m.name,
              COALESCE(m.department, '') AS exam,
              COALESCE((
                SELECT STRING_AGG(sh2.name, ' + ' ORDER BY sh2.start_time ASC, sh2.name ASC)
                  FROM public.admin_shifts sh2
                 WHERE sh2.library_id = m.library_id AND sh2.branch_id = m.branch_id AND sh2.deleted_at IS NULL
                   AND (sh2.id = m.shift_id OR sh2.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
              ), sh.name, '') AS plan,
              m.locker_id AS "lockerId"
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC, m.id ASC
        LIMIT ${MANAGER_LOCKERS_LIMITS.MEMBER_OPTIONS_LIMIT}`,
      params,
    )) as ManagerLockerMemberOption[];
  }

  async getLockerPolicy(manager: EntityManager, libraryId: string, branchId?: string): Promise<ManagerLockerPolicy | null> {
    if (branchId?.trim()) {
      return resolveCanonicalLockerPolicy(manager, libraryId, branchId.trim());
    }
    const direct = await resolveCanonicalLockerPolicy(manager, libraryId, undefined);
    if (direct) return direct;

    // Manager accounts may omit branchId in JWT; resolve an active branch policy or default branch cleanly.
    const policyBranchRows = (await manager.query(
      `SELECT branch_id FROM public.admin_locker_policies
        WHERE library_id = $1::uuid AND branch_id IS NOT NULL AND deleted_at IS NULL
        ORDER BY updated_at DESC NULLS LAST, id ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ branch_id?: string | null }>;
    if (policyBranchRows[0]?.branch_id) {
      return resolveCanonicalLockerPolicy(manager, libraryId, policyBranchRows[0].branch_id);
    }
    const branchRows = (await manager.query(
      `SELECT id FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id?: string | null }>;
    return branchRows[0]?.id ? resolveCanonicalLockerPolicy(manager, libraryId, branchRows[0].id) : null;
  }
}
