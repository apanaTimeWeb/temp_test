// RESPONSIBILITY: Parameterized SQL repository for admin_staff CRUD & branch verification.
// FLOW: AdminStaffDirectoryService -> AdminStaffDirectoryRepository -> PostgreSQL (branches, admin_staff)

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { type AdminStaffSqlRow, mapAdminStaffRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';
import { AdminStaffDirectoryRepositoryBase } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-base.repository.js';
import {
  queryStaffActivity,
  queryStaffLoginHistory,
  queryStaffSessions,
  revokeStaffSessionInDb,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-audit-queries.repository.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAccountStatus,
  AdminStaffActivityDomain,
  AdminStaffBankDetailsDomain,
  AdminStaffDirectoryDomain,
  AdminStaffLoginHistoryDomain,
  AdminStaffSessionDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-directory.repository implementation.
 */
@Injectable()
export class AdminStaffDirectoryRepository extends AdminStaffDirectoryRepositoryBase {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {
    super();
  }

  async updateStaff(
    manager: EntityManager,
    libraryId: string,
    id: string,
    patch: {
      branchId?: string;
      name?: string;
      phone?: string;
      roleLabel?: string;
      status?: AdminStaffAccountStatus;
      baseSalaryMinor?: string;
      bankDetails?: AdminStaffBankDetailsDomain;
    },
    authorizedBranchId?: string,
  ): Promise<AdminStaffDirectoryDomain> {
    if (patch.branchId) {
      const branchCheck = (await manager.query(
        `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
        [patch.branchId, libraryId],
      )) as Array<{ id: string }>;
      if (branchCheck.length === 0) {
        throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this gym');
      }
    }

    const sets: string[] = ['updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [libraryId, id];

    if (patch.branchId !== undefined) {
      params.push(patch.branchId);
      sets.push(`branch_id = $${params.length}::uuid`);
    }
    if (patch.name !== undefined) {
      params.push(patch.name);
      sets.push(`name = $${params.length}`);
    }
    if (patch.phone !== undefined) {
      params.push(patch.phone);
      sets.push(`phone = $${params.length}`);
    }
    if (patch.roleLabel !== undefined) {
      params.push(patch.roleLabel);
      sets.push(`role_label = $${params.length}`);
    }
    if (patch.status !== undefined) {
      params.push(patch.status);
      sets.push(`status = $${params.length}`);
    }
    if (patch.baseSalaryMinor !== undefined) {
      params.push(patch.baseSalaryMinor);
      sets.push(`base_salary_minor = $${params.length}::bigint`);
    }
    if (patch.bankDetails !== undefined) {
      params.push(JSON.stringify(patch.bankDetails));
      sets.push(`bank_details = $${params.length}::jsonb`);
    }

    params.push(authorizedBranchId ?? null);
    const branchPred = `$${params.length}::uuid`;
    const rows = extractReturningRows(await manager.query(
      `WITH updated AS (
         UPDATE public.admin_staff SET ${sets.join(', ')}
          WHERE library_id = $1::uuid AND id = $2::uuid AND (${branchPred} IS NULL OR branch_id = ${branchPred}) AND deleted_at IS NULL
          RETURNING *
       )
       SELECT u.*, b.name AS branch_name
         FROM updated u
         LEFT JOIN public.branches b ON b.id = u.branch_id AND b.library_id = u.library_id AND b.deleted_at IS NULL`,
      params,
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    if (patch.status !== undefined && rows[0]!.master_user_id) {
      await manager.query(
        `UPDATE public.users SET status = $2, updated_at = NOW() WHERE id = $1::uuid AND deleted_at IS NULL`,
        [rows[0]!.master_user_id, patch.status],
      );
      if (patch.status !== 'ACTIVE') {
        await manager.query(
          `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW()
            WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL`,
          [rows[0]!.master_user_id],
        );
      }
      await this.authContext?.invalidateUser(rows[0]!.master_user_id);
    }
    return mapAdminStaffRowToDomain(rows[0]!);
  }


  async softDeleteStaff(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_staff SET deleted_at = NOW(), status = 'DEACTIVATED', revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL RETURNING id, master_user_id::text AS master_user_id`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; master_user_id: string | null }>;
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    if (rows[0]!.master_user_id) {
      await manager.query(
        `UPDATE public.users SET status = 'DEACTIVATED', deleted_at = NOW(), updated_at = NOW() WHERE id = $1::uuid AND deleted_at IS NULL`,
        [rows[0]!.master_user_id],
      );
      await manager.query(
        `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = NOW(), updated_at = NOW()
          WHERE user_id = $1::uuid AND revoked_at IS NULL AND deleted_at IS NULL`,
        [rows[0]!.master_user_id],
      );
      await this.authContext?.invalidateUser(rows[0]!.master_user_id);
    }
    return { id: rows[0]!.id };
  }

  listSessions(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    staffId: string | undefined,
    limit: number,
    offset: number,
  ): Promise<{ items: AdminStaffSessionDomain[]; total: number }> {
    return queryStaffSessions(manager, libraryId, branchId, staffId, limit, offset);
  }

  async revokeSession(manager: EntityManager, libraryId: string, sessionId: string, branchId?: string): Promise<{ id: string }> {
    const result = await revokeStaffSessionInDb(manager, libraryId, sessionId, branchId);
    await this.authContext?.invalidateAllSessions();
    return result;
  }

  override async resetStaffPassword(
    manager: EntityManager,
    input: {
      libraryId: string;
      id: string;
      branchId?: string;
      passwordHash: string;
      requirePasswordChange: boolean;
    },
  ): Promise<{ staffId: string; masterUserId: string; name: string; username: string; email: string }> {
    const result = await super.resetStaffPassword(manager, input);
    await this.authContext?.invalidateUser(result.masterUserId);
    return result;
  }

  listLoginHistory(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    staffId: string | undefined,
    limit: number,
    offset: number,
  ): Promise<{ items: AdminStaffLoginHistoryDomain[]; total: number }> {
    return queryStaffLoginHistory(manager, libraryId, branchId, staffId, limit, offset);
  }

  listActivity(
    manager: EntityManager,
    libraryId: string,
    branchId: string | undefined,
    staffId: string | undefined,
    limit: number,
    offset: number,
  ): Promise<{ items: AdminStaffActivityDomain[]; total: number }> {
    return queryStaffActivity(manager, libraryId, branchId, staffId, limit, offset);
  }
}
