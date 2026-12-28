// RESPONSIBILITY: Branch-scoped read SQL repository for group admission batches, details, and options.
// FLOW: ManagerMembersGroupAdmissionRepository -> ManagerMembersGroupAdmissionRepositoryMid -> PostgreSQL

import { MANAGER_GROUP_ADMISSION_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-constants/manager-members-group-admission.constants.js';
import {
  ManagerGroupAdmissionForbiddenException,
  ManagerGroupAdmissionNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { parseSafeGroupMinor } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission.mapper.js';
import { ManagerMembersGroupAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-base.repository.js';
import {
  SQL_QUERY_1,
  SQL_QUERY_2,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';
import { buildSqlQuery1 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupOptionsPayload,
  ManagerGroupSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

/** [Scope: TENANT_DB] manager-members-group-admission-mid.repository implementation. */
export abstract class ManagerMembersGroupAdmissionRepositoryMid extends ManagerMembersGroupAdmissionRepositoryBase {
  async listGroups(
    manager: EntityManager,
    libraryId: string,
    query: { branchId?: string; search?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerGroupAdmissionDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let whereExtra = '';
    if (query.branchId) {
      params.push(query.branchId);
      whereExtra += ` AND branch_id = $${params.length}::uuid`;
    }
    if (query.search?.trim()) {
      const escaped = query.search.trim().replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      const p = `$${params.length}`;
      whereExtra += ` AND (group_name ILIKE ${p} ESCAPE '\\' OR COALESCE(organization_name, '') ILIKE ${p} ESCAPE '\\' OR coordinator_name ILIKE ${p} ESCAPE '\\' OR coordinator_phone ILIKE ${p} ESCAPE '\\' OR id::text ILIKE ${p} ESCAPE '\\')`;
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(MANAGER_GROUP_ADMISSION_LIMITS.LIST_LIMIT_MAX, Math.max(1, Number(query.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_admission_groups
        WHERE library_id = $1::uuid AND deleted_at IS NULL${whereExtra}`,
      params,
    )) as Array<{ total: number | string }>;

    const rows = (await manager.query(
      buildSqlQuery1(whereExtra, params.length + 1, params.length + 2),
      [...params, limit, offset],
    )) as ManagerGroupSqlRow[];

    return { items: rows.map((r) => this.mapGroup(r)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  async getGroupById(
    manager: EntityManager,
    libraryId: string,
    groupId: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<ManagerGroupAdmissionDomain> {
    const rows = (await manager.query(SQL_QUERY_1, [libraryId, groupId])) as ManagerGroupSqlRow[];
    const group = rows[0];
    if (!group) throw new ManagerGroupAdmissionNotFoundException('Group admission batch not found');
    if (actor.actorBranchId && group.branch_id !== actor.actorBranchId) {
      throw new ManagerGroupAdmissionForbiddenException('Cross-branch access denied');
    }
    const members = (await manager.query(
      SQL_QUERY_2,
      [libraryId, group.branch_id, groupId],
    )) as ManagerGroupAdmissionMemberSummary[];
    return this.mapGroup(group, members);
  }

  async getGroupOptions(
    manager: EntityManager,
    libraryId: string,
    requestedBranchId?: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<ManagerGroupOptionsPayload> {
    const resolvedBranchId = requestedBranchId ?? (await this.getBranchContext(manager, libraryId, actor)).branchId;
    if (resolvedBranchId && !(await this.branchBelongsToLibrary(manager, libraryId, resolvedBranchId))) {
      throw new ManagerGroupAdmissionNotFoundException('Branch not found');
    }
    const branchParams = resolvedBranchId ? [libraryId, resolvedBranchId] : [libraryId];
    const branchClause = resolvedBranchId ? ' AND branch_id = $2::uuid' : '';

    const rawPlans = (await manager.query(
      `SELECT id, name, price_minor::bigint::text AS "priceMinor",
              compare_price_minor::bigint::text AS "comparePriceMinor",
              applicable_shift_ids AS "applicableShiftIds",
              COALESCE(NULLIF(BTRIM(shift_selection_mode), ''), 'ALL_SHIFTS') AS "shiftSelectionMode"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status = 'ACTIVE'::public.admin_membership_plans_status_enum
          AND (
            $2::uuid IS NULL
            OR NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
            OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
            OR LOWER(BTRIM(branch_applicability)) = LOWER($2::text)
            OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $2::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), '')
          )
        ORDER BY price_minor ASC, id ASC LIMIT 200`,
      [libraryId, resolvedBranchId ?? null],
    )) as Array<{
      id: string;
      name: string;
      priceMinor: string;
      comparePriceMinor?: string | null;
      applicableShiftIds?: unknown;
      shiftSelectionMode?: string;
    }>;
    const plans = rawPlans.map((p) => ({
      id: p.id,
      name: p.name,
      priceMinor: parseSafeGroupMinor(p.priceMinor),
      comparePriceMinor: p.comparePriceMinor ? parseSafeGroupMinor(p.comparePriceMinor) : null,
      applicableShiftIds: Array.isArray(p.applicableShiftIds)
        ? p.applicableShiftIds.map((x) => String(x ?? '').trim()).filter(Boolean)
        : [],
      shiftSelectionMode: p.shiftSelectionMode || 'ALL_SHIFTS',
    }));

    const shifts = (await manager.query(
      `SELECT id, name FROM public.admin_shifts
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchClause}
        ORDER BY start_time ASC, id ASC LIMIT 200`,
      branchParams,
    )) as Array<{ id: string; name: string }>;

    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", status::text AS status, zone_label AS "zoneLabel" FROM public.admin_seats
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status = 'FREE'::public.admin_seats_status_enum${branchClause}
        ORDER BY COALESCE(NULLIF(BTRIM(zone_label), ''), ''), seat_code ASC, id ASC LIMIT 1000`,
      branchParams,
    )) as Array<{ id: string; seatCode: string; status: string; zoneLabel?: string | null }>;

    const availableLockers = (await manager.query(
      `SELECT id, locker_code AS "lockerCode", key_number AS "keyNumber", status::text AS status FROM public.admin_lockers
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND status = 'FREE'::public.admin_lockers_status_enum${branchClause}
        ORDER BY locker_code ASC, id ASC LIMIT 1000`,
      branchParams,
    )) as Array<{ id: string; lockerCode: string; keyNumber?: string | null; status: string }>;

    return { branchId: resolvedBranchId ?? undefined, plans, shifts, availableSeats, seats: availableSeats, availableLockers };
  }
}
