// RESPONSIBILITY: Persist Main Library Admin accounts inside libraries-overview (auto-derives unique username from email when omitted; status is strictly Active).
// FLOW: superadmin-libraries-overview-runtime.factory.ts -> SuperadminLibrariesOverviewAdminAccountRepository -> PostgreSQL

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { BadRequestException, ConflictException, ForbiddenException, Inject, NotFoundException, Optional } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import type { LibraryAdminAccountCreateInput } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-dto/superadmin-libraries-overview-admin-account-request.dto.js';

export interface ProvisionedLibraryAdminReceipt {
  readonly id: string;
  readonly libraryId: string;
  readonly name: string;
  readonly username: string;
  readonly email: string;
  readonly role: 'Admin';
  readonly status: 'Active';
  readonly isTemporaryPassword: boolean;
}

async function deriveUniqueUsername(manager: EntityManager, email: string): Promise<string> {
  const local = (email.split('@')[0] ?? 'admin').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'admin';
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = attempt === 0 ? `${local}_${randomBytes(2).toString('hex')}` : `${local}_${randomBytes(4).toString('hex')}`;
    const existing = (await manager.query(
      `SELECT 1 FROM public.superadmin_users_directory_records WHERE lower(username) = $1
       UNION ALL
       SELECT 1 FROM public.users WHERE lower(username) = $1
       LIMIT 1`,
      [candidate],
    )) as Array<Record<string, unknown>>;
    if (existing.length === 0) return candidate;
  }
  throw new ConflictException('LIBRARY.ADMIN.USERNAME_GENERATION_FAILED');
}

export class SuperadminLibrariesOverviewAdminAccountRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  async provisionMainAdmin(
    manager: EntityManager,
    libraryId: string,
    input: LibraryAdminAccountCreateInput,
  ): Promise<ProvisionedLibraryAdminReceipt> {
    const libRows = (await manager.query(
      `SELECT id::text AS id, name
       FROM public.libraries
       WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED'
       LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string; name: string }>;

    const library = libRows[0];
    if (!library) throw new NotFoundException('LIBRARY.NOT_FOUND');

    // BILL-10: Enforce active, non-expired, non-future subscription and plan ADMINS quota before creating another Admin account.
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`lib_quota:${library.id}:ADMINS`]);
    const quotaRows = (await manager.query(
      `SELECT s.id::text AS subscription_id, p.admin_limit,
              (SELECT COUNT(DISTINCT rua.user_id)::int FROM public.role_user_assignments rua
                 INNER JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
                WHERE rua.library_id = $1::uuid AND rua.deleted_at IS NULL AND LOWER(r.name) = 'admin') AS used_admins
         FROM public.superadmin_saas_subscriptions s
         LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
        WHERE s.library_id = $1::uuid AND s.deleted_at IS NULL
          AND UPPER(s.status) IN ('TRIAL', 'ACTIVE', 'PAST_DUE', 'GRACE_PERIOD')
          AND (s.starts_at IS NULL OR s.starts_at <= NOW())
          AND (s.expires_at IS NULL OR s.expires_at > NOW())
        ORDER BY s.updated_at DESC, s.id DESC
        LIMIT 1`,
      [library.id],
    )) as Array<{ subscription_id?: string | null; admin_limit?: number | string | null; used_admins?: number | string | null }>;
    const activeQuota = quotaRows[0];
    if (!activeQuota?.subscription_id) {
      throw new ForbiddenException('LIBRARY.ADMIN.ACTIVE_SUBSCRIPTION_REQUIRED');
    }
    const adminLimitRaw = activeQuota.admin_limit;
    if (adminLimitRaw !== null && adminLimitRaw !== undefined && Number.isFinite(Number(adminLimitRaw))) {
      const adminLimit = Math.trunc(Number(adminLimitRaw));
      const usedAdmins = Math.trunc(Number(activeQuota.used_admins ?? 0));
      if (usedAdmins >= adminLimit) {
        throw new ConflictException(`LIBRARY.ADMIN.QUOTA_EXCEEDED:${usedAdmins}/${adminLimit}`);
      }
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const explicitUsername = input.username?.trim().toLowerCase();
    const normalizedUsername = explicitUsername || (await deriveUniqueUsername(manager, normalizedEmail));

    const dupRows = (await manager.query(
      `SELECT id::text AS id
       FROM public.superadmin_users_directory_records
       WHERE lower(username) = $1 OR lower(email) = $2
       LIMIT 1`,
      [normalizedUsername, normalizedEmail],
    )) as Array<{ id: string }>;
    if (dupRows.length > 0) throw new ConflictException('LIBRARY.ADMIN.CONFLICT');

    const adminId = randomUUID();
    const rawPassword = input.password?.trim();
    const hasTempPassword = Boolean(rawPassword && rawPassword.length >= 8);
    if (!hasTempPassword || !rawPassword) {
      throw new BadRequestException('LIBRARY.ADMIN.PASSWORD_MIN_LENGTH');
    }
    const displayName = input.name.trim();
    const phone = input.phone?.trim() ?? null;

    const dirRows = extractReturningRows<{ id: string }>(await manager.query(
      `INSERT INTO public.superadmin_users_directory_records (
         id, username, email, display_name, phone, role, library_id, branch,
         two_factor, status, is_temporary_password, updated_at, deleted_at
       )
       VALUES ($1::uuid, $2, $3, $4, $5, 'Admin', $6::uuid, $7, false, 'Active', $8, NOW(), NULL)
       ON CONFLICT (id) DO UPDATE
       SET username = EXCLUDED.username,
           email = EXCLUDED.email,
           display_name = EXCLUDED.display_name,
           phone = EXCLUDED.phone,
           role = EXCLUDED.role,
           library_id = EXCLUDED.library_id,
           branch = EXCLUDED.branch,
           two_factor = EXCLUDED.two_factor,
           status = EXCLUDED.status,
           is_temporary_password = EXCLUDED.is_temporary_password,
           updated_at = NOW()
       WHERE public.superadmin_users_directory_records.deleted_at IS NULL
       RETURNING id::text AS id`,
      [adminId, normalizedUsername, normalizedEmail, displayName, phone, library.id, library.name, hasTempPassword],
    ));
    if (dirRows.length === 0) throw new ConflictException('LIBRARY.ADMIN.CONFLICT');

    if (hasTempPassword && rawPassword) {
      const existingUserRows = (await manager.query(
        `SELECT id::text AS id FROM public.users WHERE lower(email) = $1 OR lower(username) = $2 LIMIT 1`,
        [normalizedEmail, normalizedUsername],
      )) as Array<{ id: string }>;
      if (existingUserRows.length > 0) throw new ConflictException('LIBRARY.ADMIN.CONFLICT');

      const salt = randomBytes(16).toString('hex');
      const passwordHash = `${salt}:${scryptSync(rawPassword, salt, 64).toString('hex')}`;
      const userRows = extractReturningRows<{ id: string }>(await manager.query(
        `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
         VALUES ($1::uuid, $2, $3, $4, $5, 'ACTIVE', 0, $6, true)
         ON CONFLICT (email) DO NOTHING
         RETURNING id::text AS id`,
        [adminId, displayName, normalizedEmail, normalizedUsername, phone, passwordHash],
      ));

      const userId = userRows[0]?.id;
      if (!userId) throw new ConflictException('LIBRARY.ADMIN.CONFLICT');

      let roleRows = (await manager.query(
        `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'admin' AND deleted_at IS NULL LIMIT 1`,
      )) as Array<{ id: string }>;
      if (roleRows.length === 0) {
        const insertedRole = extractReturningRows<{ id: string }>(await manager.query(
          `INSERT INTO public.roles (id, name, description, revision)
           VALUES ($1::uuid, 'admin', 'System admin role', 0)
           ON CONFLICT DO NOTHING
           RETURNING id::text AS id`,
          [randomUUID()],
        ));
        roleRows = insertedRole.length > 0
          ? insertedRole
          : ((await manager.query(
              `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'admin' AND deleted_at IS NULL LIMIT 1`,
            )) as Array<{ id: string }>);
      }

      const roleId = roleRows[0]?.id;
      if (!roleId) throw new BadRequestException('LIBRARY.ADMIN.ROLE_NOT_FOUND');

      const existingAssign = (await manager.query(
        `SELECT id::text AS id FROM public.role_user_assignments
         WHERE user_id = $1::uuid AND role_id = $2::uuid AND deleted_at IS NULL
         LIMIT 1`,
        [userId, roleId],
      )) as Array<{ id: string }>;

      if (existingAssign.length === 0) {
        await manager.query(
          `INSERT INTO public.role_user_assignments (id, user_id, role_id, library_id)
           VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid)`,
          [randomUUID(), userId, roleId, library.id],
        );
      } else {
        await manager.query(
          `UPDATE public.role_user_assignments
           SET library_id = $1::uuid, updated_at = CURRENT_TIMESTAMP
           WHERE id = $2::uuid AND deleted_at IS NULL`,
          [library.id, existingAssign[0].id],
        );
      }
      await this.authContext?.invalidateUser(userId);
    }

    return {
      id: adminId,
      libraryId: library.id,
      name: displayName,
      username: normalizedUsername,
      email: normalizedEmail,
      role: 'Admin',
      status: 'Active',
      isTemporaryPassword: hasTempPassword,
    };
  }
}
