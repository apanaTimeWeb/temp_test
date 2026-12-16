// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-directory (SQL filtering/pagination, identity provisioning, transactional audit & outbox).
// FLOW: Services -> SuperadminUsersDirectorySearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { BadRequestException, Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SuperadminUsersDirectoryInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import type {
  SuperadminDirectoryUserRecord,
  UsersDirectoryActorContext,
  UsersDirectoryKpiSummary,
  UsersDirectoryListQueryFilters,
  UsersDirectoryRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(actor: UsersDirectoryActorContext): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = actor.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const actorRole = actor.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = actor.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%')
      ? ipCandidate
      : null;
  return { requestId, actorRole, ipAddress };
}

const USERS_DIRECTORY_COLUMNS = `
  id::text AS id,
  display_name,
  username,
  email,
  phone,
  role,
  library_id::text AS library_id,
  branch,
  two_factor,
  status,
  is_temporary_password,
  last_login_at,
  updated_at
`;

function mapDirectoryUserRow(row: Record<string, unknown>): SuperadminDirectoryUserRecord {
  const roleRaw = String(row.role ?? 'Admin');
  const role: SuperadminDirectoryUserRecord['role'] =
    roleRaw === 'SuperAdmin' || roleRaw === 'Manager' ? roleRaw : 'Admin';
  const statusRaw = String(row.status ?? 'Active');
  const status: SuperadminDirectoryUserRecord['status'] =
    statusRaw === 'Locked' || statusRaw === 'Suspended' ? statusRaw : 'Active';
  const lastLoginRaw = row.last_login_at;
  const updatedAtRaw = row.updated_at;
  return {
    id: String(row.id ?? ''),
    name: String(row.display_name || row.username || row.email || ''),
    username: String(row.username ?? ''),
    email: String(row.email ?? ''),
    ...(row.phone ? { phone: String(row.phone) } : {}),
    role,
    ...(row.library_id ? { libraryId: String(row.library_id) } : {}),
    branch: String(row.branch ?? 'Platform'),
    twoFactor: Boolean(row.two_factor),
    status,
    ...(row.is_temporary_password ? { isTemporaryPassword: true } : {}),
    ...(lastLoginRaw
      ? {
          lastLoginAt:
            lastLoginRaw instanceof Date ? lastLoginRaw.toISOString() : String(lastLoginRaw),
        }
      : {}),
    updatedAt:
      updatedAtRaw instanceof Date
        ? updatedAtRaw.toISOString()
        : String(updatedAtRaw ?? new Date().toISOString()),
  };
}

@Injectable()
export class SuperadminUsersDirectorySearchRepository implements UsersDirectoryRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async allAsync(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByIdAsync(id: string): Promise<SuperadminDirectoryUserRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminDirectoryUserRecord[]> {
    const ds = this.assertReadableSource();
    if (ids.length === 0) return [];
    try {
      const rows = (await ds.query(
        `SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = ANY($1::text[])`,
        [ids],
      )) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByUsernameOrEmailAsync(
    username: string,
    email: string,
  ): Promise<SuperadminDirectoryUserRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)) LIMIT 1`,
        [username, email],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listAsync(filters: UsersDirectoryListQueryFilters): Promise<{
    items: readonly SuperadminDirectoryUserRecord[];
    total: number;
    page: number;
    limit: number;
    summary: UsersDirectoryKpiSummary;
  }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    const search = filters.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(username ILIKE ${p} OR email ILIKE ${p} OR display_name ILIKE ${p} OR branch ILIKE ${p} OR role ILIKE ${p} OR COALESCE(phone, '') ILIKE ${p})`,
      );
    }

    const role = filters.role?.trim();
    if (role && role.toLowerCase() !== 'all') {
      params.push(role);
      conditions.push(`role = $${params.length}`);
    }

    const status = filters.status?.trim();
    if (status && status.toLowerCase() !== 'all') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }

    if (filters.twoFactor === 'enabled') {
      conditions.push(`two_factor = true`);
    } else if (filters.twoFactor === 'disabled') {
      conditions.push(`two_factor = false`);
    }

    const branch = filters.branch?.trim();
    if (branch && branch.toLowerCase() !== 'all') {
      params.push(branch);
      conditions.push(`LOWER(branch) = LOWER($${params.length})`);
    }

    const whereClause = conditions.join(' AND ');
    const offset = (filters.page - 1) * filters.limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_users_directory_records WHERE ${whereClause}`,
        params,
      )) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const summaryRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total_users,
           COUNT(*) FILTER (WHERE status = 'Active')::int AS active_count,
           COUNT(*) FILTER (WHERE status = 'Locked')::int AS locked_count,
           COUNT(*) FILTER (WHERE two_factor = true)::int AS two_factor_count,
           COUNT(*) FILTER (WHERE role = 'SuperAdmin')::int AS super_admin_count
         FROM public.superadmin_users_directory_records
         WHERE deleted_at IS NULL`,
      )) as Array<{
        total_users?: number;
        active_count?: number;
        locked_count?: number;
        two_factor_count?: number;
        super_admin_count?: number;
      }>;

      const s = summaryRows[0];
      const summary: UsersDirectoryKpiSummary = {
        totalUsers: Number(s?.total_users ?? 0),
        activeCount: Number(s?.active_count ?? 0),
        lockedCount: Number(s?.locked_count ?? 0),
        twoFactorEnabledCount: Number(s?.two_factor_count ?? 0),
        superAdminCount: Number(s?.super_admin_count ?? 0),
      };

      const pageParams = [...params, filters.limit, offset];
      const itemRows = (await ds.query(
        `SELECT ${USERS_DIRECTORY_COLUMNS}
         FROM public.superadmin_users_directory_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as Array<Record<string, unknown>>;

      return {
        items: itemRows.map(mapDirectoryUserRow),
        total,
        page: filters.page,
        limit: filters.limit,
        summary,
      };
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async saveWithAuditAsync(params: {
    record: SuperadminDirectoryUserRecord;
    operation: 'CREATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS';
    actor: UsersDirectoryActorContext;
    passwordHash?: string;
    isTemporaryPassword?: boolean;
  }): Promise<void> {
    const ds = this.assertReadableSource();
    const { record } = params;
    const validLibraryId = record.libraryId && UUID_REGEX.test(record.libraryId) ? record.libraryId : null;
    try {
      await ds.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO public.superadmin_users_directory_records (
             id, username, email, display_name, phone, role, library_id, branch,
             two_factor, status, is_temporary_password, last_login_at, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::uuid, $8, $9, $10, $11, $12::timestamptz, NOW(), NULL)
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
               last_login_at = COALESCE(EXCLUDED.last_login_at, public.superadmin_users_directory_records.last_login_at),
               updated_at = NOW(),
               deleted_at = NULL`,
          [
            record.id,
            record.username,
            record.email,
            record.name,
            record.phone ?? null,
            record.role,
            validLibraryId,
            record.branch,
            record.twoFactor,
            record.status,
            Boolean(params.isTemporaryPassword ?? record.isTemporaryPassword ?? false),
            record.lastLoginAt ?? null,
          ],
        );

        if (params.passwordHash) {
          const normalizedEmail = record.email.trim().toLowerCase();
          const statusUpper = record.status === 'Active' ? 'ACTIVE' : record.status.toUpperCase();
          const userRows = (await manager.query(
            `INSERT INTO public.users (id, display_name, email, username, phone, status, revision, password_hash, is_temporary_password)
             VALUES ($1::uuid, $2, $3, $4, $5, $6, 0, $7, $8)
             ON CONFLICT (email) DO UPDATE
             SET display_name = EXCLUDED.display_name,
                 username = EXCLUDED.username,
                 phone = COALESCE(EXCLUDED.phone, public.users.phone),
                 status = EXCLUDED.status,
                 password_hash = EXCLUDED.password_hash,
                 is_temporary_password = EXCLUDED.is_temporary_password,
                 revision = public.users.revision + 1,
                 updated_at = CURRENT_TIMESTAMP
             RETURNING id::text AS id`,
            [
              record.id,
              record.name,
              normalizedEmail,
              record.username,
              record.phone ?? null,
              statusUpper,
              params.passwordHash,
              Boolean(params.isTemporaryPassword),
            ],
          )) as Array<{ id: string }>;

          const userId = userRows[0]?.id ?? record.id;
          const targetRoleName = record.role.toLowerCase();
          let roleRows = (await manager.query(
            `SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`,
            [targetRoleName],
          )) as Array<{ id: string }>;

          if (roleRows.length === 0) {
            const insertedRole = (await manager.query(
              `INSERT INTO public.roles (id, name, description, revision)
               VALUES ($1::uuid, $2, $3, 0)
               ON CONFLICT DO NOTHING
               RETURNING id::text AS id`,
              [randomUUID(), targetRoleName, `System ${targetRoleName} role`],
            )) as Array<{ id: string }>;
            roleRows =
              insertedRole.length > 0
                ? insertedRole
                : ((await manager.query(
                    `SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`,
                    [targetRoleName],
                  )) as Array<{ id: string }>);
          }

          const roleId = roleRows[0]?.id;
          if (roleId) {
            const libRows = record.libraryId
              ? ((await manager.query(
                  `SELECT id::text AS id
                   FROM public.libraries
                   WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED'
                   LIMIT 1`,
                  [record.libraryId],
                )) as Array<{ id: string }>)
              : ((await manager.query(
                  `SELECT id::text AS id
                   FROM public.libraries
                   WHERE deleted_at IS NULL AND status <> 'SUSPENDED'
                   ORDER BY (lower(name) = lower($1)) DESC, created_at ASC
                   LIMIT 1`,
                  [record.branch],
                )) as Array<{ id: string }>);

            if (record.libraryId && libRows.length === 0) {
              throw new BadRequestException('Selected library was not found or is suspended');
            }
            const libraryId = libRows[0]?.id ?? null;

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
                [randomUUID(), userId, roleId, libraryId],
              );
            } else if (libraryId) {
              await manager.query(
                `UPDATE public.role_user_assignments
                 SET library_id = COALESCE(library_id, $1::uuid), updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2::uuid`,
                [libraryId, existingAssign[0].id],
              );
            }
          }
        }

        const auditableActorId = await this.resolveAuditableActorId(manager, params.actor.actorId);
        const normalizedMeta = normalizeAuditMeta(params.actor);

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'DIRECTORY_USER', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            params.operation,
            record.id,
            normalizedMeta.requestId,
            JSON.stringify({
              userId: record.id,
              username: record.username,
              role: record.role,
              status: record.status,
              branch: record.branch,
            }),
            normalizedMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(record.id)
          ? record.id
          : auditableActorId ?? randomUUID();

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            `superadmin.users.directory.${params.operation.toLowerCase()}`,
            outboxAggregateId,
            JSON.stringify({
              userId: record.id,
              actorId: params.actor.actorId,
              operation: params.operation,
            }),
          ],
        );
      });
      if (UUID_REGEX.test(record.id)) {
        await this.authContext?.invalidateUser(record.id);
      } else {
        await this.authContext?.invalidateAllPermissions();
      }
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof SuperadminUsersDirectoryInternalException
      ) {
        throw error;
      }
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.PERSIST_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async updateByIdAsync(
    id: string,
    patch: Partial<Pick<SuperadminDirectoryUserRecord, 'name' | 'username' | 'email' | 'role' | 'branch' | 'twoFactor' | 'status'>>,
    actor: UsersDirectoryActorContext,
    operation: 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS',
  ): Promise<SuperadminDirectoryUserRecord | undefined> {
    const existing = await this.findByIdAsync(id);
    if (!existing) return undefined;
    const updated: SuperadminDirectoryUserRecord = Object.freeze({
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
    await this.saveWithAuditAsync({ record: updated, operation, actor });
    return updated;
  }

  /**
   * Soft-deletes a directory user and revokes active sessions and role assignments atomically.
   */
  async softDeleteByIdAsync(
    id: string,
    actor: UsersDirectoryActorContext,
  ): Promise<SuperadminDirectoryUserRecord | undefined> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        const currentRows = (await manager.query(
          `SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records
           WHERE id = $1 AND deleted_at IS NULL
           FOR UPDATE`,
          [id],
        )) as Array<Record<string, unknown>>;
        const existing = currentRows[0] ? mapDirectoryUserRow(currentRows[0]) : undefined;
        if (!existing) return undefined;

        await manager.query(
          `UPDATE public.superadmin_users_directory_records
           SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1 AND deleted_at IS NULL`,
          [id],
        );

        let deletedUserUuid: string | null = UUID_REGEX.test(id) ? id : null;
        if (deletedUserUuid) {
          await manager.query(
            `UPDATE public.users
             SET status = 'SUSPENDED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid AND deleted_at IS NULL`,
            [deletedUserUuid],
          );
        } else {
          const emailRows = (await manager.query(
            `UPDATE public.users
             SET status = 'SUSPENDED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
             WHERE LOWER(email) = LOWER($1) AND deleted_at IS NULL
             RETURNING id::text AS id`,
            [existing.email],
          )) as Array<{ id: string }>;
          deletedUserUuid = emailRows[0]?.id ?? null;
        }

        if (deletedUserUuid) {
          await manager.query(
            `UPDATE public.user_sessions
             SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP
             WHERE user_id = $1::uuid AND status = 'ACTIVE'`,
            [deletedUserUuid],
          );
          await manager.query(
            `UPDATE public.role_user_assignments
             SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
             WHERE user_id = $1::uuid AND deleted_at IS NULL`,
            [deletedUserUuid],
          );
        }

        const auditableActorId = await this.resolveAuditableActorId(manager, actor.actorId);
        const normalizedMeta = normalizeAuditMeta(actor);

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, old_value, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'DELETE_DIRECTORY_USER', CURRENT_TIMESTAMP, 'SUCCESS',
             'DIRECTORY_USER', $4, $5::uuid, $6::jsonb, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            existing.id,
            normalizedMeta.requestId,
            JSON.stringify({
              userId: existing.id,
              username: existing.username,
              role: existing.role,
              status: existing.status,
            }),
            JSON.stringify({ deleted: true }),
            normalizedMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(existing.id)
          ? existing.id
          : auditableActorId ?? randomUUID();

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, 'IDENTITY.USER.DELETED', $3::uuid, $4::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            outboxAggregateId,
            JSON.stringify({
              userId: existing.id,
              actorId: actor.actorId,
              operation: 'DELETE_DIRECTORY_USER',
            }),
          ],
        );

        if (deletedUserUuid) {
          await this.authContext?.invalidateUser(deletedUserUuid);
        }

        return Object.freeze({
          ...existing,
          status: 'Suspended',
          updatedAt: new Date().toISOString(),
        });
      });
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.DELETE_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async recordWhatsappDispatchAsync(params: {
    actor: UsersDirectoryActorContext;
    eligibleUserIds: readonly string[];
    skippedCount: number;
    messageLength: number;
  }): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (manager) => {
        const auditableActorId = await this.resolveAuditableActorId(manager, params.actor.actorId);
        const normalizedMeta = normalizeAuditMeta(params.actor);
        const campaignId = randomUUID();

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'BULK_WHATSAPP_DISPATCH', CURRENT_TIMESTAMP, 'SUCCESS',
             'DIRECTORY_USER', $4, $5::uuid, $6::jsonb, $7::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            campaignId,
            normalizedMeta.requestId,
            JSON.stringify({
              dispatchedCount: params.eligibleUserIds.length,
              skippedCount: params.skippedCount,
              messageLength: params.messageLength,
            }),
            normalizedMeta.ipAddress,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, 'superadmin.users.directory.whatsapp_dispatched', $3::uuid, $4::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            auditableActorId ?? campaignId,
            JSON.stringify({
              campaignId,
              eligibleUserIds: params.eligibleUserIds,
              actorId: params.actor.actorId,
            }),
          ],
        );
      });
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.WHATSAPP_AUDIT_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listLibrariesAsync(search?: string): Promise<ReadonlyArray<{ id: string; name: string; code: string; city: string }>> {
    const ds = this.assertReadableSource();
    try {
      const q = search?.trim() ?? '';
      const params: unknown[] = [];
      const whereSearch = q
        ? (() => {
            params.push(`%${q}%`);
            return 'AND (name ILIKE $1 OR code ILIKE $1 OR city ILIKE $1)';
          })()
        : '';
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, COALESCE(city, '') AS city
         FROM public.libraries
         WHERE deleted_at IS NULL ${whereSearch}
         ORDER BY name ASC
         LIMIT 100`,
        params,
      )) as Array<{ id: unknown; name: unknown; code: unknown; city: unknown }>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        code: String(row.code ?? ''),
        city: String(row.city ?? ''),
      }));
    } catch (error) {
      if (error instanceof SuperadminUsersDirectoryInternalException) throw error;
      throw new SuperadminUsersDirectoryInternalException(
        `USERS.DIRECTORY.LIBRARIES_QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
