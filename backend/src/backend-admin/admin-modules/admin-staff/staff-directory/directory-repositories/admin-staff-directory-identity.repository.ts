// RESPONSIBILITY: Concern-split identity repository for staff user provisioning, password resets, and targeted cache invalidation.
// FLOW: AdminStaffDirectoryService -> AdminStaffDirectoryIdentityRepository -> PostgreSQL (users, roles, role_user_assignments, user_sessions)

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { recordCorePasswordHistory } from '@/core/security/core-password-policy.helper.js';
import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminStaffDirectoryConflictException,
  AdminStaffDirectoryForbiddenException,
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
  ) { }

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
        `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id, branch_ref_id)
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid)`,
        [randomUUID(), masterUserId, roleRows[0].id, input.libraryId, input.branchId],
      );
    }
    return masterUserId;
  }

  /** Verifies a masterUserId exists and holds ONLY the 'manager' role inside the caller's library. */
  async assertTenantManagerUser(manager: EntityManager, libraryId: string, masterUserId: string): Promise<void> {
    const userRows = (await manager.query(
      `SELECT id::text AS id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [masterUserId],
    )) as Array<{ id: string }>;
    if (userRows.length === 0) {
      throw new AdminStaffDirectoryConflictException('Referenced platform user does not exist');
    }
    const assignments = (await manager.query(
      `SELECT rua.library_id::text AS library_id, LOWER(r.name) AS role_name
         FROM public.role_user_assignments rua
         INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
        WHERE rua.user_id = $1::uuid AND rua.deleted_at IS NULL
          AND (rua.expires_at IS NULL OR rua.expires_at > NOW())`,
      [masterUserId],
    )) as Array<{ library_id: string | null; role_name: string }>;
    const normalizedLib = libraryId.toLowerCase();
    const hasScopedManager = assignments.some((a) => (a.library_id ?? '').toLowerCase() === normalizedLib && a.role_name === 'manager');
    const hasForeignOrPrivileged = assignments.some((a) => (a.library_id ?? '').toLowerCase() !== normalizedLib || a.role_name !== 'manager');
    if (!hasScopedManager || hasForeignOrPrivileged) {
      throw new AdminStaffDirectoryForbiddenException('Target user cannot be modified outside this library manager scope');
    }
  }

  /** Resets a verified tenant-manager password under FOR UPDATE lock and revokes tenant-scoped active sessions (never global email fallback). */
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
    if (staff.status !== 'ACTIVE') {
      throw new AdminStaffDirectoryConflictException('Cannot reset password for suspended or deactivated staff');
    }

    // Reset is only valid for an already-linked, tenant-verified manager account. Unlinked staff must be provisioned via create, never silently re-bound here.
    if (!staff.master_user_id) throw new AdminStaffDirectoryNotFoundException('No linked login account for this staff member; provision a new account instead');
    const masterUserId = staff.master_user_id;
    await this.assertTenantManagerUser(manager, input.libraryId, masterUserId);

    const prevUserRows = (await manager.query(
      `SELECT password_hash FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1 FOR UPDATE`,
      [masterUserId],
    )) as Array<{ password_hash?: string | null }>;
    const previousPasswordHash = prevUserRows[0]?.password_hash ?? null;

    const updated = extractReturningRows(await manager.query(
      `UPDATE public.users
          SET password_hash = $2, is_temporary_password = $3, password_changed_at = clock_timestamp(), locked_at = NULL, lock_reason = NULL,
              status = CASE WHEN UPPER(status) = 'LOCKED' THEN 'ACTIVE' ELSE status END,
              revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE id = $1::uuid AND deleted_at IS NULL
          AND EXISTS (
            SELECT 1 FROM public.role_user_assignments rua
             WHERE rua.user_id = public.users.id
               AND rua.library_id = $4::uuid
               AND rua.deleted_at IS NULL
               AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
          )
        RETURNING id::text AS id`,
      [masterUserId, input.passwordHash, input.requirePasswordChange, input.libraryId],
    )) as Array<{ id: string }>;
    if (updated.length === 0) throw new AdminStaffDirectoryNotFoundException('Linked platform user account is not reachable in this tenant');
    if (previousPasswordHash) {
      await recordCorePasswordHistory(manager, masterUserId, previousPasswordHash, 10);
    }

    await manager.query(
      `UPDATE public.user_sessions
          SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
        WHERE user_id = $1::uuid AND UPPER(status) = 'ACTIVE' AND revoked_at IS NULL AND deleted_at IS NULL
          AND (expires_at IS NULL OR expires_at > NOW())
          AND EXISTS (
            SELECT 1 FROM public.role_user_assignments rua
             WHERE rua.user_id = public.user_sessions.user_id
               AND rua.library_id = $2::uuid
               AND rua.deleted_at IS NULL
               AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
          )`,
      [masterUserId, input.libraryId],
    );
    return { staffId: staff.id, masterUserId, name: staff.name, username: staff.username, email: staff.email };
  }

  /** Invalidates a user auth cache post-commit. */
  async invalidateUser(userId: string): Promise<void> {
    await this.authContext?.invalidateUser(userId);
  }

  /** Invalidates a single revoked session without wiping unrelated tenants' caches. */
  async invalidateRevokedSession(userId: string, sessionId: string): Promise<void> {
    await this.authContext?.invalidateSession(userId, sessionId);
  }
}

