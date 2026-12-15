// RESPONSIBILITY: Transactional SQL repository for group admissions (manager_admission_groups + linked admin_members, seats, subscriptions, payments).
// FLOW: ManagerMembersGroupAdmissionRepository -> ManagerMembersGroupAdmissionRepositoryMid -> PostgreSQL

import { buildSqlQuery1 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.helper.js';
import { SQL_QUERY_1, SQL_QUERY_2 } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-sql.constants.js';
import { ManagerGroupAdmissionNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { ManagerMembersGroupAdmissionRepositoryBase } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-base.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type { ManagerGroupAdmissionListQueryDto } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-dto/manager-members-group-admission.dto.js';

interface GroupRow {
  id: string;
  branch_id: string;
  group_name: string;
  organization_name: string | null;
  coordinator_name: string;
  coordinator_phone: string;
  plan_id: string;
  member_count: number;
  discount_minor: string;
  total_fee_minor: string;
  currency: string;
  status: string;
}

/**
 * [Scope: TENANT_DB] manager-members-group-admission-mid.repository implementation.
 */
export abstract class ManagerMembersGroupAdmissionRepositoryMid extends ManagerMembersGroupAdmissionRepositoryBase {

  async listGroups(
    manager: EntityManager,
    libraryId: string,
    query: ManagerGroupAdmissionListQueryDto,
  ): Promise<{ items: ManagerGroupAdmissionDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    const branchFilter = query.branchId ? ` AND branch_id = $2::uuid` : '';
    if (query.branchId) params.push(query.branchId);

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_admission_groups
        WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      buildSqlQuery1(branchFilter, params.length + 1, params.length + 2),
      [...params, limit, offset],
    )) as GroupRow[];

    return { items: rows.map((r) => this.mapGroup(r)), total: countRows[0]?.total ?? 0, page, limit };
  }


  async getGroupById(
    manager: EntityManager,
    libraryId: string,
    groupId: string,
  ): Promise<ManagerGroupAdmissionDomain> {
    const rows = (await manager.query(
      SQL_QUERY_1,
      [libraryId, groupId],
    )) as GroupRow[];

    const group = rows[0];
    if (!group) throw new ManagerGroupAdmissionNotFoundException('Group admission batch not found');

    const members = (await manager.query(
      SQL_QUERY_2,
      [libraryId, groupId],
    )) as ManagerGroupAdmissionMemberSummary[];

    return this.mapGroup(group, members);
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
  ): Promise<{ branchId: string | null }> {
    const settingsRows = (await manager.query(
      `SELECT branch_id AS "branchId" FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) return { branchId: settingsRows[0].branchId };
    const branchRows = (await manager.query(
      `SELECT id AS "branchId" FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return { branchId: branchRows[0]?.branchId ?? null };
  }

  async getGroupOptions(
    manager: EntityManager,
    libraryId: string,
    requestedBranchId?: string,
  ) {
    const resolvedBranchId = requestedBranchId ?? (await this.getBranchContext(manager, libraryId)).branchId;
    const branchFilterParams = resolvedBranchId ? [libraryId, resolvedBranchId] : [libraryId];
    const branchClause = resolvedBranchId ? ' AND branch_id = $2::uuid' : '';
    const plans = (await manager.query(
      `SELECT id, name, price_minor::int AS "priceMinor" FROM public.admin_membership_plans WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE' ORDER BY price_minor ASC LIMIT 100`,
      [libraryId],
    )) as Array<{ id: string; name: string; priceMinor: number }>;
    const shifts = (await manager.query(
      `SELECT id, name FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchClause} ORDER BY start_time ASC LIMIT 100`,
      branchFilterParams,
    )) as Array<{ id: string; name: string }>;
    const availableSeats = (await manager.query(
      `SELECT id, seat_code AS "seatCode", status FROM public.admin_seats WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'FREE'${branchClause} ORDER BY seat_code ASC LIMIT 500`,
      branchFilterParams,
    )) as Array<{ id: string; seatCode: string; status: string }>;
    return { branchId: resolvedBranchId ?? undefined, plans, shifts, availableSeats, seats: availableSeats };
  }
}
