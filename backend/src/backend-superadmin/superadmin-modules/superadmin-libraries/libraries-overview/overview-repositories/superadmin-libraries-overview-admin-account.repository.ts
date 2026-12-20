// RESPONSIBILITY: Persist Main Library Admin accounts inside libraries-overview without cross-module imports.
// FLOW: superadmin-libraries-overview-runtime.factory.ts -> SuperadminLibrariesOverviewAdminAccountRepository -> PostgreSQL

import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { BadRequestException, ConflictException, Inject, NotFoundException, Optional } from '@nestjs/common';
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
  readonly isTemporaryPassword: boolean;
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
    if (!library) {
      throw new NotFoundException('LIBRARY.NOT_FOUND');
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedUsername = input.username.trim().toLowerCase();

    const dupRows = (await manager.query(
      `SELECT id::text AS id
       FROM public.superadmin_users_directory_records
       WHERE lower(username) = $1 OR lower(email) = $2
       LIMIT 1`,
      [normalizedUsername, normalizedEmail],
    )) as Array<{ id: string }>;

    if (dupRows.length > 0) {
      throw new ConflictException('LIBRARY.ADMIN.CONFLICT');
    }

    const adminId = randomUUID();
    const now = new Date().toISOString();
    const rawPassword = input.password?.trim();
    const hasTempPassword = Boolean(rawPassword && rawPassword.length >= 8);

    const directoryRecord = {
      id: adminId,
      name: input.name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      role: 'Admin' as const,
      branch: library.name,
      libraryId: library.id,
      ...(input.phone?.trim() ? { phone: input.phone.trim() } : {}),
      status: 'Active',
      twoFactor: false,
      ...(hasTempPassword ? { isTemporaryPassword: true } : {}),
      updatedAt: now,
    };

    const dirRows = (await manager.query(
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
      [
        adminId,
        normalizedUsername,
        normalizedEmail,
        directoryRecord.name,
        directoryRecord.phone ?? null,
        library.id,
        directoryRecord.branch,
        hasTempPassword,
      ],
    )) as Array<{ id: string }>;

    if (dirRows.length === 0) {
      throw new ConflictException('LIBRARY.ADMIN.CONFLICT');
    }

    if (hasTempPassword && rawPassword) {
      const existingUserRows = (await manager.query(
        `SELECT id::text AS id FROM public.users WHERE lower(email) = $1 LIMIT 1`,
        [normalizedEmail],
      )) as Array<{ id: string }>;
      if (existingUserRows.length > 0) {
        throw new ConflictException('LIBRARY.ADMIN.CONFLICT');
      }

      const salt = randomBytes(16).toString('hex');
      const derived = scryptSync(rawPassword, salt, 64).toString('hex');
      const passwordHash = `${salt}:${derived}`;

      const userRows = (await manager.query(
        `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
         VALUES ($1::uuid, $2, $3, $4, $5, 'ACTIVE', 0, $6, true)
         ON CONFLICT (email) DO NOTHING
         RETURNING id::text AS id`,
        [adminId, input.name.trim(), normalizedEmail, normalizedUsername, input.phone?.trim() ?? null, passwordHash],
      )) as Array<{ id: string }>;

      const userId = userRows[0]?.id;
      if (!userId) {
        throw new ConflictException('LIBRARY.ADMIN.CONFLICT');
      }

      let roleRows = (await manager.query(
        `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'admin' AND deleted_at IS NULL LIMIT 1`,
      )) as Array<{ id: string }>;

      if (roleRows.length === 0) {
        const insertedRole = (await manager.query(
          `INSERT INTO public.roles (id, name, description, revision)
           VALUES ($1::uuid, 'admin', 'System admin role', 0)
           ON CONFLICT DO NOTHING
           RETURNING id::text AS id`,
          [randomUUID()],
        )) as Array<{ id: string }>;
        roleRows = insertedRole.length > 0
          ? insertedRole
          : ((await manager.query(
              `SELECT id::text AS id FROM public.roles WHERE lower(name) = 'admin' AND deleted_at IS NULL LIMIT 1`,
            )) as Array<{ id: string }>);
      }

      const roleId = roleRows[0]?.id;
      if (!roleId) {
        throw new BadRequestException('LIBRARY.ADMIN.ROLE_NOT_FOUND');
      }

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
      name: input.name.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      role: 'Admin',
      isTemporaryPassword: hasTempPassword,
    };
  }
}
