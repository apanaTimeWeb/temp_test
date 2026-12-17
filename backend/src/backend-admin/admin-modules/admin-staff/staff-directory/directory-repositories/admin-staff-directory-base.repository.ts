// RESPONSIBILITY: Parameterized SQL repository for admin_staff CRUD & branch verification.
// FLOW: AdminStaffDirectoryRepository -> AdminStaffDirectoryRepositoryBase -> PostgreSQL (admin_staff, branches)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';
import { type AdminStaffSqlRow, mapAdminStaffRowToDomain } from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-mappers/admin-staff-directory.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminStaffAccountStatus,
  AdminStaffBankDetailsDomain,
  AdminStaffDirectoryDomain,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-domain/admin-staff-directory.domain.js';

/**
 * [Scope: TENANT_DB] admin-staff-directory-base.repository implementation.
 */
export abstract class AdminStaffDirectoryRepositoryBase {
  async syncMissingLibraryManagers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<void> {
    await manager.query(
      `WITH target_branch AS (
         SELECT id
           FROM public.branches
          WHERE library_id = $1::uuid
            AND deleted_at IS NULL
          ORDER BY CASE WHEN $2::uuid IS NOT NULL AND id = $2::uuid THEN 0 ELSE 1 END,
                   CASE WHEN status = 'active' THEN 0 ELSE 1 END,
                   created_at ASC
          LIMIT 1
       )
       INSERT INTO public.admin_staff (
         library_id, branch_id, master_user_id, staff_code,
         name, username, email, phone, role_label, status,
         base_salary_minor, currency
       )
       SELECT
         rua.library_id,
         tb.id,
         u.id,
         'MGR-' || UPPER(SUBSTRING(REPLACE(u.id::text, '-', ''), 1, 6)),
         LEFT(COALESCE(NULLIF(BTRIM(u.display_name), ''), NULLIF(BTRIM(u.username), ''), SPLIT_PART(u.email, '@', 1)), 120),
         LEFT(COALESCE(NULLIF(BTRIM(u.username), ''), LEFT(SPLIT_PART(u.email, '@', 1), 50) || '_' || SUBSTRING(REPLACE(u.id::text, '-', ''), 1, 6)), 60),
         LOWER(LEFT(u.email, 254)),
         LEFT(COALESCE(NULLIF(BTRIM(u.phone), ''), 'N/A'), 32),
         'Manager',
         CASE
           WHEN UPPER(COALESCE(u.status, 'ACTIVE')) IN ('SUSPENDED', 'LOCKED') THEN 'SUSPENDED'
           WHEN UPPER(COALESCE(u.status, 'ACTIVE')) = 'DEACTIVATED' THEN 'DEACTIVATED'
           ELSE 'ACTIVE'
         END,
         0,
         'INR'
       FROM public.role_user_assignments rua
       INNER JOIN public.roles r
         ON r.id = rua.role_id AND r.deleted_at IS NULL AND LOWER(r.name) = 'manager'
       INNER JOIN public.users u
         ON u.id = rua.user_id AND u.deleted_at IS NULL
       CROSS JOIN target_branch tb
       WHERE rua.library_id = $1::uuid
         AND rua.deleted_at IS NULL
         AND NOT EXISTS (
           SELECT 1
             FROM public.admin_staff s
            WHERE s.library_id = rua.library_id
              AND (
                s.master_user_id = u.id
                OR (s.deleted_at IS NULL AND (LOWER(s.email) = LOWER(u.email) OR LOWER(s.username) = LOWER(u.username)))
              )
         )
       ON CONFLICT DO NOTHING`,
      [libraryId, branchId ?? null],
    );
  }

  async listStaff(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    roleLabel?: string,
    limit = 25,
    offset = 0,
  ): Promise<{ items: AdminStaffDirectoryDomain[]; total: number }> {
    await this.syncMissingLibraryManagers(manager, libraryId, branchId);
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND s.status = $${params.length}`;
    }
    if (roleLabel) {
      params.push(roleLabel);
      whereSql += ` AND LOWER(s.role_label) = LOWER($${params.length})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_staff s${whereSql}`,
      params,
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rows = (await manager.query(
      `SELECT s.*, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        ${whereSql}
        ORDER BY s.created_at DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, limit, offset],
    )) as AdminStaffSqlRow[];
    return { items: rows.map(mapAdminStaffRowToDomain), total };
  }


  /**
   * @description Executes getById operation.
   * @returns Promise resolving to the operation result.
   */
  async getById(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminStaffDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT s.*, b.name AS branch_name
         FROM public.admin_staff s
         LEFT JOIN public.branches b ON b.id = s.branch_id AND b.library_id = s.library_id AND b.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.id = $2::uuid AND ($3::uuid IS NULL OR s.branch_id = $3::uuid) AND s.deleted_at IS NULL`,
      [libraryId, id, branchId ?? null],
    )) as AdminStaffSqlRow[];
    if (rows.length === 0) throw new AdminStaffDirectoryNotFoundException();
    return mapAdminStaffRowToDomain(rows[0]!);
  }

  /**
   * [Scope: MASTER_DB] Provisions a new platform user for staff login without overwriting existing users.
   */
  async provisionMasterUser(
    manager: EntityManager,
    input: {
      libraryId: string;
      name: string;
      email: string;
      username: string;
      phone: string;
      status: AdminStaffAccountStatus;
      passwordHash: string;
    },
  ): Promise<string> {
    const existing = (await manager.query(
      `SELECT id::text AS id FROM public.users
       WHERE deleted_at IS NULL AND (lower(email) = lower($1) OR lower(username) = lower($2))
       LIMIT 1`,
      [input.email, input.username],
    )) as Array<{ id: string }>;
    if (existing.length > 0) {
      throw new AdminStaffDirectoryConflictException('A platform user with this email or username already exists');
    }

    const userRows = extractReturningRows(await manager.query(
      `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
       VALUES ($1::uuid, $2, lower($3), $4, $5, $6, 0, $7, true)
       RETURNING id::text AS id`,
      [randomUUID(), input.name, input.email, input.username, input.phone, input.status, input.passwordHash],
    )) as Array<{ id: string }>;

    const masterUserId = userRows[0]?.id;
    if (!masterUserId) {
      throw new AdminStaffDirectoryConflictException('Failed to provision user account');
    }

    let roleRows = (await manager.query(
      `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'manager' AND deleted_at IS NULL LIMIT 1`,
    )) as Array<{ id: string }>;
    if (roleRows.length === 0) {
      roleRows = extractReturningRows(await manager.query(
        `INSERT INTO public.roles (id, name, description, revision)
         VALUES ($1::uuid, 'manager', 'System manager role', 0)
         ON CONFLICT DO NOTHING
         RETURNING id::text AS id`,
        [randomUUID()],
      )) as Array<{ id: string }>;
      if (roleRows.length === 0) {
        roleRows = (await manager.query(
          `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'manager' AND deleted_at IS NULL LIMIT 1`,
        )) as Array<{ id: string }>;
      }
    }
    const roleId = roleRows[0]?.id;
    if (roleId) {
      await manager.query(
        `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`,
        [randomUUID(), masterUserId, roleId, input.libraryId],
      );
    }
    return masterUserId;
  }


  async createStaff(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      masterUserId: string | null;
      branchManagerAssignmentId: string | null;
      staffCode: string | null;
      name: string;
      username: string;
      email: string;
      phone: string;
      roleLabel: string;
      status: AdminStaffAccountStatus;
      baseSalaryMinor: string;
      currency: string;
      bankDetails: AdminStaffBankDetailsDomain | null;
    },
  ): Promise<AdminStaffDirectoryDomain> {
    const branchCheck = (await manager.query(
      `SELECT id, name FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string; name?: string | null }>;
    if (branchCheck.length === 0) {
      throw new AdminStaffDirectoryValidationException('Referenced branchId does not exist for this gym');
    }

    const dup = (await manager.query(
      `SELECT id FROM public.admin_staff
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND (LOWER(username) = LOWER($2) OR LOWER(email) = LOWER($3))`,
      [input.libraryId, input.username, input.email],
    )) as Array<{ id: string }>;
    if (dup.length > 0) {
      throw new AdminStaffDirectoryConflictException('Username or email already exists for this gym');
    }

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_staff (
        library_id, branch_id, master_user_id, branch_manager_assignment_id,
        staff_code, name, username, email, phone, role_label, status,
        base_salary_minor, currency, bank_details
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid,
        $5, $6, $7, LOWER($8), $9, $10, $11,
        $12::bigint, $13, $14::jsonb
      ) RETURNING *`,
      [
        input.libraryId,
        input.branchId,
        input.masterUserId,
        input.branchManagerAssignmentId,
        input.staffCode,
        input.name,
        input.username,
        input.email,
        input.phone,
        input.roleLabel,
        input.status,
        input.baseSalaryMinor,
        input.currency,
        input.bankDetails ? JSON.stringify(input.bankDetails) : null,
      ],
    )) as AdminStaffSqlRow[];
    return mapAdminStaffRowToDomain({ ...rows[0]!, branch_name: rows[0]!.branch_name ?? branchCheck[0]!.name ?? null });
  }

  async insertAuditLog(
    manager: EntityManager,
    entry: {
      libraryId: string;
      actorId?: string | null;
      operation: string;
      resourceType: string;
      resourceId: string;
      reason: string;
    },
  ): Promise<void> {
    await manager.query(
      `INSERT INTO public.audit_logs
        (id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id)
       VALUES ($1::uuid, $2::uuid, $3, NOW(), 'SUCCESS', $4, $5, $6::uuid, $7, $8::uuid)`,
      [
        randomUUID(),
        entry.actorId ?? null,
        entry.operation,
        entry.resourceType,
        entry.resourceId,
        randomUUID(),
        entry.reason,
        entry.libraryId,
      ],
    );
  }

  async resetStaffPassword(
    manager: EntityManager,
    input: {
      libraryId: string;
      id: string;
      branchId?: string;
      passwordHash: string;
      requirePasswordChange: boolean;
    },
  ): Promise<{ staffId: string; masterUserId: string; name: string; username: string; email: string }> {
    const staffRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, master_user_id::text AS master_user_id,
              name, username, email, phone, status
         FROM public.admin_staff
        WHERE library_id = $1::uuid
          AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [input.libraryId, input.id, input.branchId ?? null],
    )) as Array<{
      id: string;
      branch_id: string;
      master_user_id: string | null;
      name: string;
      username: string;
      email: string;
      phone: string;
      status: AdminStaffAccountStatus;
    }>;

    const staff = staffRows[0];
    if (!staff) throw new AdminStaffDirectoryNotFoundException();

    let masterUserId = staff.master_user_id;
    if (masterUserId) {
      const updatedById = extractReturningRows(
        await manager.query(
          `UPDATE public.users
              SET password_hash = $2,
                  is_temporary_password = $3,
                  locked_at = NULL,
                  lock_reason = NULL,
                  status = CASE WHEN UPPER(status) = 'LOCKED' THEN 'ACTIVE' ELSE status END,
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE id = $1::uuid AND deleted_at IS NULL
            RETURNING id::text AS id`,
          [masterUserId, input.passwordHash, input.requirePasswordChange],
        ),
      ) as Array<{ id: string }>;
      if (updatedById.length === 0) masterUserId = null;
    }

    if (!masterUserId) {
      const updatedByEmail = extractReturningRows(
        await manager.query(
          `UPDATE public.users
              SET password_hash = $2,
                  is_temporary_password = $3,
                  locked_at = NULL,
                  lock_reason = NULL,
                  status = CASE WHEN UPPER(status) = 'LOCKED' THEN 'ACTIVE' ELSE status END,
                  revision = revision + 1,
                  updated_at = CURRENT_TIMESTAMP
            WHERE lower(email) = lower($1) AND deleted_at IS NULL
            RETURNING id::text AS id`,
          [staff.email, input.passwordHash, input.requirePasswordChange],
        ),
      ) as Array<{ id: string }>;
      masterUserId = updatedByEmail[0]?.id ?? null;
    }

    if (!masterUserId) {
      masterUserId = await this.provisionMasterUser(manager, {
        libraryId: input.libraryId,
        name: staff.name,
        email: staff.email,
        username: staff.username,
        phone: staff.phone || 'N/A',
        status: staff.status,
        passwordHash: input.passwordHash,
      });
      await manager.query(
        `UPDATE public.users
            SET is_temporary_password = $2,
                updated_at = CURRENT_TIMESTAMP
          WHERE id = $1::uuid`,
        [masterUserId, input.requirePasswordChange],
      );
    }

    if (staff.master_user_id !== masterUserId) {
      await manager.query(
        `UPDATE public.admin_staff
            SET master_user_id = $2::uuid,
                revision = revision + 1,
                updated_at = CURRENT_TIMESTAMP
          WHERE id = $1::uuid AND deleted_at IS NULL`,
        [staff.id, masterUserId],
      );
    }

    await manager.query(
      `UPDATE public.user_sessions
          SET status = 'REVOKED',
              revoked_at = CURRENT_TIMESTAMP
        WHERE user_id = $1::uuid AND status = 'ACTIVE'`,
      [masterUserId],
    );

    await manager.query(
      `UPDATE public.superadmin_users_directory_records
          SET is_temporary_password = $2,
              updated_at = NOW()
        WHERE deleted_at IS NULL
          AND (id = $1 OR lower(email) = lower($3))`,
      [masterUserId, input.requirePasswordChange, staff.email],
    );

    return {
      staffId: staff.id,
      masterUserId,
      name: staff.name,
      username: staff.username,
      email: staff.email,
    };
  }
}
