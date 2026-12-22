// RESPONSIBILITY: Base repository providing domain mapping, branch ownership check, and tenant businessDate.
// FLOW: ManagerMembersGroupAdmissionRepositoryMid -> ManagerMembersGroupAdmissionRepositoryBase -> PostgreSQL

import { ManagerGroupAdmissionNotFoundException } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-exceptions/manager-members-group-admission.exceptions.js';
import { ManagerMembersGroupAdmissionMapper } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-mappers/manager-members-group-admission.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerGroupAdmissionDomain,
  ManagerGroupAdmissionMemberSummary,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-domain/manager-members-group-admission.domain.js';
import type {
  ManagerGroupActorContext,
  ManagerGroupSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-types/manager-members-group-admission.types.js';

/** [Scope: TENANT_DB] manager-members-group-admission-base.repository implementation. */
export abstract class ManagerMembersGroupAdmissionRepositoryBase {
  protected mapGroup(
    row: ManagerGroupSqlRow,
    members?: ManagerGroupAdmissionMemberSummary[],
  ): ManagerGroupAdmissionDomain {
    return ManagerMembersGroupAdmissionMapper.toGroupDomain(row, members);
  }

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

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
    actor: ManagerGroupActorContext = {},
  ): Promise<{ branchId: string | null }> {
    if (actor.actorBranchId) {
      if (!(await this.branchBelongsToLibrary(manager, libraryId, actor.actorBranchId))) {
        throw new ManagerGroupAdmissionNotFoundException('Branch not found');
      }
      return { branchId: actor.actorBranchId };
    }
    const settingsRows = (await manager.query(
      `SELECT branch_id AS "branchId" FROM public.admin_branch_settings
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, branch_id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    if (settingsRows[0]?.branchId) return { branchId: settingsRows[0].branchId };
    const branchRows = (await manager.query(
      `SELECT id AS "branchId" FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC LIMIT 1`,
      [libraryId],
    )) as Array<{ branchId: string }>;
    return { branchId: branchRows[0]?.branchId ?? null };
  }
}
