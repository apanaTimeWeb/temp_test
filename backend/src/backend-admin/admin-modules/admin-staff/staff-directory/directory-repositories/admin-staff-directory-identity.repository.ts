// RESPONSIBILITY: Concern-split identity repository for staff user provisioning, password resets, and targeted cache invalidation.
// FLOW: AdminStaffDirectoryService -> AdminStaffDirectoryIdentityRepository -> PostgreSQL (users, roles, role_user_assignments, user_sessions)

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryNotFoundException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ProvisionMasterUserInput,
  ResetStaffPasswordInput,
  ResetStaffPasswordResult,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-types/admin-staff-directory.types.js';

@Injectable()
export class AdminStaffDirectoryIdentityRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /** Provisions a new platform user without overwriting existing accounts. */
  async provisionMasterUser(manager: EntityManager, input: ProvisionMasterUserInput): Promise<string> {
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
    if (!masterUserId) throw new AdminStaffDirectoryConflictException('Failed to provision user account');

    let roleRows = (await manager.query(
      `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'manager' AND deleted_at IS NULL LIMIT 1`,
    )) as Array<{ id: string }>;
    if (roleRows.length === 0) {
      roleRows = extractReturningRows(await manager.query(
        `INSERT INTO public.roles (id, name, description, revision)
         VALUES ($1::uuid, 'manager', 'System manager role', 0)
         ON CONFLICT DO NOTHING RETURNING id::text AS id`,
        [randomUUID()],
      )) as Array<{ id: string }>;
      if (roleRows.length === 0) {
        roleRows = (await manager.query(
          `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'manager' AND deleted_at IS NULL LIMIT 1`,
        )) as Array<{ id: string }>;
      }
    }
    if (roleRows[0]?.id) {
      await manager.query(
        `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`,
        [randomUUID(), masterUserId, roleRows[0].id, input.libraryId],
      );
    }
    return masterUserId;
  }

  /** Resets staff password under FOR UPDATE lock, revokes active sessions, and invalidates targeted auth cache. */
  async resetStaffPassword(manager: EntityManager, input: ResetStaffPasswordInput): Promise<ResetStaffPasswordResult> {
    const staffRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, master_user_id::text AS master_user_id,
              name, username, email, phone, status::text AS status
         FROM public.admin_staff
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        FOR UPDATE`,
      [input.libraryId, input.id, input.branchId ?? null],
    )) as Array<{ id: string; branch_id: string; master_user_id: string | null; name: string; username: string; email: string; phone: string; status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED' }>;
    const staff = staffRows[0];
    if (!staff) throw new AdminStaffDirectoryNotFoundException();

    let masterUserId = staff.master_user_id;
    const updateSql = `UPDATE public.users
        SET password_hash = $2, is_temporary_password = $3, locked_at = NULL, lock_reason = NULL,
            status = CASE WHEN UPPER(status) = 'LOCKED' THEN 'ACTIVE' ELSE status END,
            revision = revision + 1, updated_at = CURRENT_TIMESTAMP`;
    if (masterUserId) {
      const updatedById = extractReturningRows(await manager.query(`${updateSql} WHERE id = $1::uuid AND deleted_at IS NULL RETURNING id::text AS id`, [masterUserId, input.passwordHash, input.requirePasswordChange])) as Array<{ id: string }>;
      if (updatedById.length === 0) masterUserId = null;
    }
    if (!masterUserId) {
      const updatedByEmail = extractReturningRows(await manager.query(`${updateSql} WHERE lower(email) = lower($1) AND deleted_at IS NULL RETURNING id::text AS id`, [staff.email, input.passwordHash, input.requirePasswordChange])) as Array<{ id: string }>;
      masterUserId = updatedByEmail[0]?.id ?? null;
    }
    if (!masterUserId) {
      masterUserId = await this.provisionMasterUser(manager, {
        libraryId: input.libraryId, name: staff.name, email: staff.email, username: staff.username,
        phone: staff.phone || 'N/A', status: staff.status, passwordHash: input.passwordHash,
      });
      await manager.query(`UPDATE public.users SET is_temporary_password = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid`, [masterUserId, input.requirePasswordChange]);
    }
    if (staff.master_user_id !== masterUserId) {
      await manager.query(`UPDATE public.admin_staff SET master_user_id = $2::uuid, revision = revision + 1, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [staff.id, masterUserId]);
    }
    await manager.query(
      `UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP
        WHERE user_id = $1::uuid AND status = 'ACTIVE' AND revoked_at IS NULL AND deleted_at IS NULL AND (expires_at IS NULL OR expires_at > NOW())`,
      [masterUserId],
    );
    await this.authContext?.invalidateUser(masterUserId);
    return { staffId: staff.id, masterUserId, name: staff.name, username: staff.username, email: staff.email };
  }

  /** Invalidates a single revoked session without wiping unrelated tenants' caches. */
  async invalidateRevokedSession(userId: string, sessionId: string): Promise<void> {
    await this.authContext?.invalidateSession(userId, sessionId);
  }
}
