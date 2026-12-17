// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-roles-permissions (no RAM Map/seed; SQL pagination/filtering; transactional audit & outbox).
// FLOW: SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SuperadminUsersRolesPermissionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';

export type RoleCategory = 'internal_platform' | 'tenant_library' | 'custom_staff';
export type RoleAccessScope = 'platform_wide' | 'tenant_all_branches' | 'single_branch' | 'custom_scope';

export interface RoleDefinitionRecord {
  readonly roleKey: string;
  readonly name: string;
  readonly roleCategory: RoleCategory;
  readonly scope: RoleAccessScope;
  readonly description: string;
  readonly userCount: number;
  readonly isSystemRole: boolean;
  readonly temporaryExpiryAllowed: boolean;
  readonly permissions: Record<string, Record<string, boolean>>;
  readonly updatedAt: string;
}

export interface RolesPermissionsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface RolesListFilters {
  readonly search?: string;
  readonly roleCategory?: string;
  readonly page: number;
  readonly limit: number;
}

export interface RolesListKpiSummary {
  readonly totalRoles: number;
  readonly platformRoles: number;
  readonly tenantRoles: number;
}

export interface SecurityUsersListFilters {
  readonly search?: string;
  readonly status?: 'all' | 'active' | 'locked';
  readonly page: number;
  readonly limit: number;
}

export interface SecurityUsersKpiSummary {
  readonly totalAccounts: number;
  readonly lockedAccounts: number;
  readonly mfaEnabledCount: number;
}

export interface RolesPermissionsRepositoryPort {
  findAllAsync(): Promise<RoleDefinitionRecord[]>;
  listPaginatedAsync(filters: RolesListFilters): Promise<{
    items: RoleDefinitionRecord[];
    total: number;
    page: number;
    limit: number;
    summary: RolesListKpiSummary;
  }>;
  findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined>;
  saveWithAuditAsync(params: {
    record: RoleDefinitionRecord;
    actor: RolesPermissionsActorContext;
    operation: 'ROLE_CREATED' | 'ROLE_PERMISSIONS_UPDATED';
  }): Promise<RoleDefinitionRecord>;
  softDeleteWithAuditAsync(
    roleKey: string,
    actor: RolesPermissionsActorContext,
  ): Promise<boolean>;
  listUsersPaginatedAsync(filters: SecurityUsersListFilters): Promise<{
    items: Record<string, unknown>[];
    total: number;
    page: number;
    limit: number;
    summary: SecurityUsersKpiSummary;
  }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(actor: RolesPermissionsActorContext): {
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

const ROLE_DIRECTORY_COLUMNS = `
  role_key,
  name,
  role_category,
  scope,
  description,
  user_count,
  is_system_role,
  temporary_expiry_allowed,
  permissions,
  updated_at
`;

function hydrateRoleRow(raw: Record<string, unknown>, liveCount?: number): RoleDefinitionRecord {
  const roleKey = String(raw.role_key ?? raw.roleKey ?? '');
  const roleCategoryRaw = String(raw.role_category ?? raw.roleCategory ?? 'custom_staff');
  const roleCategory: RoleCategory =
    roleCategoryRaw === 'internal_platform' || roleCategoryRaw === 'tenant_library'
      ? roleCategoryRaw
      : 'custom_staff';
  const scopeRaw = String(raw.scope ?? 'single_branch');
  const scope: RoleAccessScope =
    scopeRaw === 'platform_wide' || scopeRaw === 'tenant_all_branches' || scopeRaw === 'custom_scope'
      ? scopeRaw
      : 'single_branch';
  const updatedRaw = raw.updated_at ?? raw.updatedAt;
  return {
    roleKey,
    name: String(raw.name || roleKey),
    roleCategory,
    scope,
    description: String(raw.description ?? ''),
    userCount: typeof liveCount === 'number' ? liveCount : Number(raw.user_count ?? raw.userCount ?? 0),
    isSystemRole: Boolean(raw.is_system_role ?? raw.isSystemRole ?? false),
    temporaryExpiryAllowed: Boolean(raw.temporary_expiry_allowed ?? raw.temporaryExpiryAllowed ?? true),
    permissions:
      raw.permissions && typeof raw.permissions === 'object'
        ? (raw.permissions as Record<string, Record<string, boolean>>)
        : {},
    updatedAt:
      updatedRaw instanceof Date
        ? updatedRaw.toISOString()
        : String(updatedRaw ?? new Date().toISOString()),
  };
}

@Injectable()
export class SuperadminUsersRolesPermissionsWriteRepository implements RolesPermissionsRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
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

  async findAllAsync(): Promise<RoleDefinitionRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT rec.role_key, rec.name, rec.role_category, rec.scope, rec.description,
                rec.user_count, rec.is_system_role, rec.temporary_expiry_allowed, rec.permissions, rec.updated_at,
                COALESCE((
                  SELECT COUNT(DISTINCT rua.user_id)::int
                  FROM public.roles core_r
                  JOIN public.role_user_assignments rua
                    ON rua.role_id = core_r.id AND rua.deleted_at IS NULL
                  WHERE core_r.deleted_at IS NULL
                    AND (
                      lower(core_r.name) = lower(COALESCE(NULLIF(rec.name, ''), rec.role_key))
                      OR regexp_replace(upper(core_r.name), '[^A-Z0-9]+', '_', 'g') = rec.role_key
                    )
                ), rec.user_count) AS live_user_count
         FROM public.superadmin_users_roles_records rec
         WHERE rec.deleted_at IS NULL
         ORDER BY rec.role_key ASC`,
      )) as Array<Record<string, unknown>>;
      return rows.map((r) => hydrateRoleRow(r, Number(r.live_user_count ?? r.user_count ?? 0)));
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listPaginatedAsync(filters: RolesListFilters): Promise<{
    items: RoleDefinitionRecord[];
    total: number;
    page: number;
    limit: number;
    summary: RolesListKpiSummary;
  }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['rec.deleted_at IS NULL'];
    const params: unknown[] = [];

    const search = filters.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(rec.role_key ILIKE ${p} OR rec.name ILIKE ${p} OR rec.description ILIKE ${p})`,
      );
    }

    const cat = filters.roleCategory?.trim();
    if (cat && cat.toLowerCase() !== 'all') {
      params.push(cat);
      conditions.push(`rec.role_category = $${params.length}`);
    }

    const whereClause = conditions.join(' AND ');
    const page = Math.max(1, filters.page);
    const limit = Math.max(1, Math.min(200, filters.limit));
    const offset = (page - 1) * limit;

    try {
      const summaryRows = (await ds.query(
        `SELECT COUNT(*)::int AS total_roles,
                COUNT(*) FILTER (WHERE role_category = 'internal_platform')::int AS platform_roles,
                COUNT(*) FILTER (WHERE role_category IN ('tenant_library', 'custom_staff'))::int AS tenant_roles
         FROM public.superadmin_users_roles_records
         WHERE deleted_at IS NULL`,
      )) as Array<{ total_roles: number; platform_roles: number; tenant_roles: number }>;

      const queryParams = [...params, limit, offset];
      const limitParam = `$${params.length + 1}`;
      const offsetParam = `$${params.length + 2}`;

      const rows = (await ds.query(
        `SELECT rec.role_key, rec.name, rec.role_category, rec.scope, rec.description,
                rec.user_count, rec.is_system_role, rec.temporary_expiry_allowed, rec.permissions, rec.updated_at,
                COUNT(*) OVER()::int AS filtered_total,
                COALESCE((
                  SELECT COUNT(DISTINCT rua.user_id)::int
                  FROM public.roles core_r
                  JOIN public.role_user_assignments rua
                    ON rua.role_id = core_r.id AND rua.deleted_at IS NULL
                  WHERE core_r.deleted_at IS NULL
                    AND (
                      lower(core_r.name) = lower(COALESCE(NULLIF(rec.name, ''), rec.role_key))
                      OR regexp_replace(upper(core_r.name), '[^A-Z0-9]+', '_', 'g') = rec.role_key
                    )
                ), rec.user_count) AS live_user_count
         FROM public.superadmin_users_roles_records rec
         WHERE ${whereClause}
         ORDER BY rec.is_system_role DESC, rec.role_key ASC
         LIMIT ${limitParam} OFFSET ${offsetParam}`,
        queryParams,
      )) as Array<Record<string, unknown>>;

      const s = summaryRows[0];
      return {
        items: rows.map((r) => hydrateRoleRow(r, Number(r.live_user_count ?? r.user_count ?? 0))),
        total: rows.length > 0 ? Number(rows[0].filtered_total ?? rows.length) : 0,
        page,
        limit,
        summary: {
          totalRoles: Number(s?.total_roles ?? 0),
          platformRoles: Number(s?.platform_roles ?? 0),
          tenantRoles: Number(s?.tenant_roles ?? 0),
        },
      };
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${ROLE_DIRECTORY_COLUMNS}
         FROM public.superadmin_users_roles_records
         WHERE deleted_at IS NULL AND role_key = $1
         LIMIT 1`,
        [roleKey],
      )) as Array<Record<string, unknown>>;
      return rows[0] ? hydrateRoleRow(rows[0]) : undefined;
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async saveWithAuditAsync(params: {
    record: RoleDefinitionRecord;
    actor: RolesPermissionsActorContext;
    operation: 'ROLE_CREATED' | 'ROLE_PERMISSIONS_UPDATED';
  }): Promise<RoleDefinitionRecord> {
    const ds = this.assertReadableSource();
    const { record, actor, operation } = params;
    try {
      await ds.transaction(async (manager) => {
        await manager.query(
          `INSERT INTO public.superadmin_users_roles_records (
             role_key, name, role_category, scope, description, user_count,
             is_system_role, temporary_expiry_allowed, permissions, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, NOW(), NULL)
           ON CONFLICT (role_key) DO UPDATE
           SET name = EXCLUDED.name,
               role_category = EXCLUDED.role_category,
               scope = EXCLUDED.scope,
               description = EXCLUDED.description,
               user_count = EXCLUDED.user_count,
               is_system_role = EXCLUDED.is_system_role,
               temporary_expiry_allowed = EXCLUDED.temporary_expiry_allowed,
               permissions = EXCLUDED.permissions,
               updated_at = NOW(),
               deleted_at = NULL`,
          [
            record.roleKey,
            record.name,
            record.roleCategory,
            record.scope,
            record.description,
            record.userCount,
            record.isSystemRole,
            record.temporaryExpiryAllowed,
            JSON.stringify(record.permissions ?? {}),
          ],
        );

        const existingCore = (await manager.query(
          `SELECT id::text AS id FROM public.roles
           WHERE lower(name) = lower($1) AND deleted_at IS NULL
           LIMIT 1`,
          [record.name],
        )) as Array<{ id: string }>;

        if (existingCore.length === 0) {
          await manager.query(
            `INSERT INTO public.roles (id, name, description, role_category, scope, is_system_role, temporary_expiry_allowed, revision)
             VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, 0)
             ON CONFLICT DO NOTHING`,
            [
              randomUUID(),
              record.name,
              record.description,
              record.roleCategory,
              record.scope,
              record.isSystemRole,
              record.temporaryExpiryAllowed,
            ],
          );
        } else {
          await manager.query(
            `UPDATE public.roles
             SET description = $2,
                 role_category = COALESCE($3, role_category),
                 scope = COALESCE($4, scope),
                 revision = revision + 1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $1::uuid`,
            [existingCore[0].id, record.description, record.roleCategory, record.scope],
          );
        }

        const auditableActorId = await this.resolveAuditableActorId(manager, actor.actorId);
        const normalizedMeta = normalizeAuditMeta(actor);

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'ROLE_DEFINITION', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            operation,
            record.roleKey,
            normalizedMeta.requestId,
            JSON.stringify({
              roleKey: record.roleKey,
              name: record.name,
              roleCategory: record.roleCategory,
              scope: record.scope,
            }),
            normalizedMeta.ipAddress,
          ],
        );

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
            `superadmin.users.roles_permissions.${operation.toLowerCase()}`,
            auditableActorId ?? randomUUID(),
            JSON.stringify({ roleKey: record.roleKey, actorId: actor.actorId, operation }),
          ],
        );
      });
      await this.authContext?.invalidateAllPermissions();
      return record;
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.PERSIST_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async softDeleteWithAuditAsync(
    roleKey: string,
    actor: RolesPermissionsActorContext,
  ): Promise<boolean> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (manager) => {
        const res = await manager.query(
          `UPDATE public.superadmin_users_roles_records
           SET deleted_at = NOW(), updated_at = NOW()
           WHERE role_key = $1 AND deleted_at IS NULL
           RETURNING role_key`,
          [roleKey],
        );
        const rows = Array.isArray(res[0]) ? res[0] : res;
        if (!Array.isArray(rows) || rows.length === 0) {
          return false;
        }

        const auditableActorId = await this.resolveAuditableActorId(manager, actor.actorId);
        const normalizedMeta = normalizeAuditMeta(actor);

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, 'ROLE_DELETED', CURRENT_TIMESTAMP, 'SUCCESS',
             'ROLE_DEFINITION', $4, $5::uuid, $6::jsonb, $7::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            roleKey,
            normalizedMeta.requestId,
            JSON.stringify({ roleKey, deleted: true }),
            normalizedMeta.ipAddress,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, 'superadmin.users.roles_permissions.role_deleted', $3::uuid, $4::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            auditableActorId ?? randomUUID(),
            JSON.stringify({ roleKey, actorId: actor.actorId }),
          ],
        );
        await this.authContext?.invalidateAllPermissions();
        return true;
      });
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.DELETE_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  /**
   * @description Lists security account state by querying shared core identity/authorization tables + own lock/elevation tables (zero cross-submodule directory table reads).
   */
  async listUsersPaginatedAsync(filters: SecurityUsersListFilters): Promise<{
    items: Record<string, unknown>[];
    total: number;
    page: number;
    limit: number;
    summary: SecurityUsersKpiSummary;
  }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['u.deleted_at IS NULL'];
    const params: unknown[] = [];

    const search = filters.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(u.display_name ILIKE ${p} OR u.email ILIKE ${p} OR COALESCE(u.username, '') ILIKE ${p} OR COALESCE(u.phone, '') ILIKE ${p})`,
      );
    }

    const isLockedSql = `(UPPER(COALESCE(u.status, '')) IN ('LOCKED', 'SUSPENDED') OR COALESCE(l.locked, false) = true)`;
    if (filters.status === 'locked') {
      conditions.push(isLockedSql);
    } else if (filters.status === 'active') {
      conditions.push(`NOT ${isLockedSql}`);
    }

    const whereClause = conditions.join(' AND ');
    const page = Math.max(1, filters.page);
    const limit = Math.max(1, Math.min(200, filters.limit));
    const offset = (page - 1) * limit;

    try {
      const summaryRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total_accounts,
           COUNT(*) FILTER (WHERE ${isLockedSql})::int AS locked_accounts,
           COUNT(*) FILTER (WHERE EXISTS (
             SELECT 1 FROM public.user_mfa_enrollments mfa
             WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL
               AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
           ))::int AS mfa_enabled_count
         FROM public.users u
         LEFT JOIN public.superadmin_security_account_locks l ON l.user_id = u.id::text
         WHERE u.deleted_at IS NULL`,
      )) as Array<{ total_accounts: number; locked_accounts: number; mfa_enabled_count: number }>;

      const queryParams = [...params, limit, offset];
      const limitParam = `$${params.length + 1}`;
      const offsetParam = `$${params.length + 2}`;

      const rows = (await ds.query(
        `SELECT
           u.id::text AS id,
           u.display_name AS name,
           u.email,
           COALESCE(u.username, '') AS username,
           COALESCE(u.phone, '') AS phone,
           u.status,
           u.updated_at,
           COUNT(*) OVER()::int AS filtered_total,
           role_info.role_id,
           role_info.role_name,
           role_info.role_category,
           role_info.library_id,
           role_info.library_name,
           ${isLockedSql} AS is_locked,
           l.reason AS lock_reason,
           e.elevated_role AS elevation_role,
           e.expires_at AS elevation_expires_at,
           e.justification AS elevation_justification,
           EXISTS (
             SELECT 1 FROM public.user_mfa_enrollments mfa
             WHERE mfa.user_id = u.id AND mfa.deleted_at IS NULL
               AND UPPER(COALESCE(mfa.status, '')) IN ('ACTIVE', 'VERIFIED', 'ENROLLED')
           ) AS mfa_enabled,
           COALESCE((
             SELECT json_agg(json_build_object(
               'sessionId', s.id::text,
               'device', s.device,
               'ip', 'Verified IP',
               'browser', s.device,
               'location', 'Session Active',
               'startedAt', to_char(COALESCE(s.started_at, s.created_at), 'YYYY-MM-DD HH24:MI'),
               'isCurrent', false
             ) ORDER BY s.last_seen_at DESC)
             FROM public.user_sessions s
             WHERE s.user_id = u.id AND s.deleted_at IS NULL AND s.revoked_at IS NULL
               AND UPPER(COALESCE(s.status, 'ACTIVE')) = 'ACTIVE'
           ), '[]'::json) AS active_sessions,
           COALESCE((
             SELECT json_agg(la_row)
             FROM (
               SELECT json_build_object(
                 'id', la.id::text,
                 'timestamp', to_char(la.occurred_at, 'YYYY-MM-DD HH24:MI'),
                 'ip', COALESCE(host(la.ip_address), 'Internal Audit'),
                 'device', COALESCE(la.device, 'Console'),
                 'browser', COALESCE(la.browser, 'Web'),
                 'status', CASE WHEN UPPER(la.status) = 'SUCCESS' THEN 'SUCCESS' ELSE 'FAILED' END,
                 'failureReason', la.failure_reason
               ) AS la_row
               FROM public.user_login_attempts la
               WHERE la.user_id = u.id
               ORDER BY la.occurred_at DESC
               LIMIT 10
             ) recent_la
           ), '[]'::json) AS login_history
         FROM public.users u
         LEFT JOIN LATERAL (
           SELECT
             r.id::text AS role_id,
             r.name AS role_name,
             r.role_category,
             lib.id::text AS library_id,
             lib.name AS library_name
           FROM public.role_user_assignments rua
           JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
           LEFT JOIN public.libraries lib ON lib.id = rua.library_id AND lib.deleted_at IS NULL
           WHERE rua.user_id = u.id AND rua.deleted_at IS NULL
           ORDER BY rua.created_at DESC
           LIMIT 1
         ) role_info ON TRUE
         LEFT JOIN public.superadmin_security_account_locks l ON l.user_id = u.id::text
         LEFT JOIN public.superadmin_security_account_elevations e ON e.user_id = u.id::text
         WHERE ${whereClause}
         ORDER BY u.updated_at DESC
         LIMIT ${limitParam} OFFSET ${offsetParam}`,
        queryParams,
      )) as Array<Record<string, unknown>>;

      const s = summaryRows[0];
      const items = rows.map((row) => {
        const rawExpires = row.elevation_expires_at;
        const expiresAt =
          rawExpires instanceof Date
            ? rawExpires.toISOString()
            : typeof rawExpires === 'string'
              ? rawExpires
              : undefined;
        const hasValidElevation = Boolean(expiresAt && new Date(expiresAt).getTime() > Date.now());
        return {
          id: String(row.id ?? ''),
          name: String(row.name ?? 'Unknown User'),
          email: String(row.email ?? ''),
          username: String(row.username ?? ''),
          phone: String(row.phone ?? ''),
          roleId: String(row.role_id ?? 'user'),
          roleName: String(row.role_name ?? 'Staff'),
          role: String(row.role_name ?? 'Staff'),
          roleCategory: row.role_category ? String(row.role_category) : undefined,
          libraryId: row.library_id ? String(row.library_id) : undefined,
          libraryName: row.library_name ? String(row.library_name) : undefined,
          status: row.is_locked ? 'Locked' : 'Active',
          isLocked: Boolean(row.is_locked),
          mfaEnabled: Boolean(row.mfa_enabled),
          mfaVerified: Boolean(row.mfa_enabled),
          twoFactor: Boolean(row.mfa_enabled),
          lastActive: row.updated_at ? new Date(String(row.updated_at)).toISOString().slice(0, 16).replace('T', ' ') : 'Never',
          hasTemporaryPermissions: hasValidElevation,
          temporaryPermissionExpiry: hasValidElevation && expiresAt
            ? `${expiresAt.slice(0, 10)} (${String(row.elevation_justification ?? 'Temporary elevation')})`
            : undefined,
          activeSessions: Array.isArray(row.active_sessions) ? row.active_sessions : [],
          loginHistory: Array.isArray(row.login_history) ? row.login_history : [],
        };
      });

      return {
        items,
        total: rows.length > 0 ? Number(rows[0].filtered_total ?? rows.length) : 0,
        page,
        limit,
        summary: {
          totalAccounts: Number(s?.total_accounts ?? 0),
          lockedAccounts: Number(s?.locked_accounts ?? 0),
          mfaEnabledCount: Number(s?.mfa_enabled_count ?? 0),
        },
      };
    } catch (error) {
      if (error instanceof SuperadminUsersRolesPermissionsInternalException) throw error;
      throw new SuperadminUsersRolesPermissionsInternalException(
        `USERS.ROLES.USERS_QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
