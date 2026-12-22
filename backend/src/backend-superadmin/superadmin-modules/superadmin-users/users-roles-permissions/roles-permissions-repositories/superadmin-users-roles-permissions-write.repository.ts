// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-roles-permissions (no soft-delete resurrection, post-commit cache invalidation, Rule 50 outbox).
// FLOW: SuperadminUsersRolesPermissionsRoleCreateService -> SuperadminUsersRolesPermissionsWriteRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_USERS_ROLES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import {
  SuperadminUsersRolesPermissionsConflictException,
  SuperadminUsersRolesPermissionsInternalException,
  SuperadminUsersRolesPermissionsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-exceptions/superadmin-users-roles-permissions-exceptions.js';
import { querySecurityUsersPaginated } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-users-read.helpers.js';
import {
  LIVE_USER_COUNT_SQL, ROLE_DIRECTORY_COLUMNS, ROLES_SUMMARY_SQL, UUID_REGEX, escapeRolesLikePattern,
  hydrateRoleRow, mapRolesPgError, normalizeRolesAuditMeta,
  type RoleDefinitionRecord, type RolesListFilters, type RolesListKpiSummary,
  type RolesPermissionsActorContext, type RolesPermissionsRepositoryPort, type SecurityUsersKpiSummary, type SecurityUsersListFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.helpers.js';

export type {
  RoleAccessScope, RoleCategory, RoleDefinitionRecord, RolesListFilters, RolesListKpiSummary,
  RolesPermissionsActorContext, RolesPermissionsRepositoryPort, SecurityUsersKpiSummary, SecurityUsersListFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-repositories/superadmin-users-roles-permissions-write.helpers.js';

@Injectable()
export class SuperadminUsersRolesPermissionsWriteRepository implements RolesPermissionsRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsersRolesPermissionsInternalException('USERS.ROLES.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(tx: { query(sql: string, params?: unknown[]): Promise<unknown> }, actorId: string): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(`SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async findAllAsync(): Promise<RoleDefinitionRecord[]> {
    try {
      const rows = (await this.assertReadableSource().query(
        `SELECT rec.role_key, rec.name, rec.role_category, rec.scope, rec.description, rec.user_count, rec.is_system_role, rec.temporary_expiry_allowed, rec.permissions, rec.updated_at, ${LIVE_USER_COUNT_SQL} AS live_user_count
         FROM public.superadmin_users_roles_records rec WHERE rec.deleted_at IS NULL ORDER BY rec.role_key ASC`,
      )) as Array<Record<string, unknown>>;
      return rows.map((r) => hydrateRoleRow(r, Number(r.live_user_count ?? r.user_count ?? 0)));
    } catch (error) { mapRolesPgError(error, 'USERS.ROLES.QUERY_FAILED'); }
  }

  async listPaginatedAsync(filters: RolesListFilters): Promise<{ items: RoleDefinitionRecord[]; total: number; page: number; limit: number; summary: RolesListKpiSummary }> {
    const ds = this.assertReadableSource();
    const conditions: string[] = ['rec.deleted_at IS NULL'];
    const params: unknown[] = [];
    const search = filters.search?.trim();
    if (search) {
      params.push(`%${escapeRolesLikePattern(search)}%`);
      const p = `$${params.length}`;
      conditions.push(`(rec.role_key ILIKE ${p} ESCAPE '\\' OR rec.name ILIKE ${p} ESCAPE '\\' OR rec.description ILIKE ${p} ESCAPE '\\')`);
    }
    const cat = filters.roleCategory?.trim();
    if (cat && cat.toLowerCase() !== 'all') { params.push(cat); conditions.push(`rec.role_category = $${params.length}`); }
    const page = Math.min(10000, Math.max(1, filters.page));
    const limit = Math.max(1, Math.min(200, filters.limit));
    const queryParams = [...params, limit, (page - 1) * limit];
    try {
      const [summaryRows, rows] = await Promise.all([
        ds.query(ROLES_SUMMARY_SQL) as Promise<Array<{ total_roles: number; platform_roles: number; tenant_roles: number }>>,
        ds.query(
          `SELECT rec.role_key, rec.name, rec.role_category, rec.scope, rec.description, rec.user_count, rec.is_system_role, rec.temporary_expiry_allowed, rec.permissions, rec.updated_at,
             COUNT(*) OVER()::int AS filtered_total, ${LIVE_USER_COUNT_SQL} AS live_user_count
           FROM public.superadmin_users_roles_records rec WHERE ${conditions.join(' AND ')}
           ORDER BY rec.is_system_role DESC, rec.role_key ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          queryParams,
        ) as Promise<Array<Record<string, unknown>>>,
      ]);
      const s = summaryRows[0];
      return {
        items: rows.map((r) => hydrateRoleRow(r, Number(r.live_user_count ?? r.user_count ?? 0))),
        total: rows.length > 0 ? Number(rows[0].filtered_total ?? rows.length) : 0, page, limit,
        summary: { totalRoles: Number(s?.total_roles ?? 0), platformRoles: Number(s?.platform_roles ?? 0), tenantRoles: Number(s?.tenant_roles ?? 0) },
      };
    } catch (error) { mapRolesPgError(error, 'USERS.ROLES.QUERY_FAILED'); }
  }

  async findByKeyAsync(roleKey: string): Promise<RoleDefinitionRecord | undefined> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${ROLE_DIRECTORY_COLUMNS} FROM public.superadmin_users_roles_records WHERE deleted_at IS NULL AND role_key = $1 LIMIT 1`, [roleKey])) as Array<Record<string, unknown>>;
      return rows[0] ? hydrateRoleRow(rows[0]) : undefined;
    } catch (error) { mapRolesPgError(error, 'USERS.ROLES.QUERY_FAILED'); }
  }

  async saveWithAuditAsync(params: { record: RoleDefinitionRecord; actor: RolesPermissionsActorContext; operation: 'ROLE_CREATED' | 'ROLE_PERMISSIONS_UPDATED' }): Promise<RoleDefinitionRecord> {
    const ds = this.assertReadableSource();
    const { record, actor, operation } = params;
    const meta = normalizeRolesAuditMeta(actor);
    try {
      await ds.transaction(async (tx) => {
        if (operation === 'ROLE_CREATED') {
          const inserted = (await tx.query(
            `INSERT INTO public.superadmin_users_roles_records (role_key, name, role_category, scope, description, user_count, is_system_role, temporary_expiry_allowed, permissions, updated_at, deleted_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, NOW(), NULL) ON CONFLICT (role_key) DO NOTHING RETURNING role_key`,
            [record.roleKey, record.name, record.roleCategory, record.scope, record.description, record.userCount, record.isSystemRole, record.temporaryExpiryAllowed, JSON.stringify(record.permissions ?? {})],
          )) as Array<{ role_key: string }>;
          if (inserted.length === 0) throw new SuperadminUsersRolesPermissionsConflictException(`USERS.ROLES.ALREADY_EXISTS:${record.roleKey}`);
        } else {
          const updated = (await tx.query(
            `UPDATE public.superadmin_users_roles_records SET name=$2, role_category=$3, scope=$4, description=$5, user_count=$6, is_system_role=$7, temporary_expiry_allowed=$8, permissions=$9::jsonb, updated_at=NOW()
             WHERE role_key = $1 AND deleted_at IS NULL RETURNING role_key`,
            [record.roleKey, record.name, record.roleCategory, record.scope, record.description, record.userCount, record.isSystemRole, record.temporaryExpiryAllowed, JSON.stringify(record.permissions ?? {})],
          )) as Array<{ role_key: string }>;
          if (updated.length === 0) throw new SuperadminUsersRolesPermissionsNotFoundException(record.roleKey);
        }
        const existingCore = (await tx.query(`SELECT id::text AS id FROM public.roles WHERE lower(name) = lower($1) AND deleted_at IS NULL LIMIT 1`, [record.name])) as Array<{ id: string }>;
        if (existingCore.length === 0) {
          await tx.query(`INSERT INTO public.roles (id, name, description, role_category, scope, is_system_role, temporary_expiry_allowed, revision) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, 0) ON CONFLICT DO NOTHING`, [randomUUID(), record.name, record.description, record.roleCategory, record.scope, record.isSystemRole, record.temporaryExpiryAllowed]);
        } else {
          await tx.query(`UPDATE public.roles SET description=$2, role_category=COALESCE($3, role_category), scope=COALESCE($4, scope), revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND deleted_at IS NULL`, [existingCore[0].id, record.description, record.roleCategory, record.scope]);
        }
        const actorUuid = await this.resolveAuditableActorId(tx, actor.actorId);
        await tx.query(`INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address) VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'ROLE_DEFINITION', $5::text, $6::uuid, $7::jsonb, $8::inet)`, [randomUUID(), actorUuid, meta.actorRole, operation, record.roleKey, meta.requestId, JSON.stringify({ roleKey: record.roleKey, name: record.name, roleCategory: record.roleCategory, scope: record.scope }), meta.ipAddress]);
        const eventType = operation === 'ROLE_CREATED' ? SUPERADMIN_USERS_ROLES_EVENTS.CREATED : SUPERADMIN_USERS_ROLES_EVENTS.PERMISSIONS_UPDATED;
        await tx.query(`INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status) VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`, [randomUUID(), randomUUID(), eventType, actorUuid ?? randomUUID(), JSON.stringify({ roleKey: record.roleKey, actorId: actor.actorId, operation })]);
      });
      await this.authContext?.invalidateAllPermissions();
      return record;
    } catch (error) { mapRolesPgError(error, 'USERS.ROLES.PERSIST_FAILED'); }
  }

  async softDeleteWithAuditAsync(roleKey: string, actor: RolesPermissionsActorContext): Promise<boolean> {
    const ds = this.assertReadableSource();
    const meta = normalizeRolesAuditMeta(actor);
    try {
      const deleted = await ds.transaction(async (tx) => {
        const res = await tx.query(`UPDATE public.superadmin_users_roles_records SET deleted_at = NOW(), updated_at = NOW() WHERE role_key = $1 AND deleted_at IS NULL RETURNING role_key`, [roleKey]);
        const rows = Array.isArray(res[0]) ? res[0] : res;
        if (!Array.isArray(rows) || rows.length === 0) return false;
        const actorUuid = await this.resolveAuditableActorId(tx, actor.actorId);
        await tx.query(`INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address) VALUES ($1::uuid, $2::uuid, $3, 'ROLE_DELETED', CURRENT_TIMESTAMP, 'SUCCESS', 'ROLE_DEFINITION', $4::text, $5::uuid, $6::jsonb, $7::inet)`, [randomUUID(), actorUuid, meta.actorRole, roleKey, meta.requestId, JSON.stringify({ roleKey, deleted: true }), meta.ipAddress]);
        await tx.query(`INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status) VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`, [randomUUID(), randomUUID(), SUPERADMIN_USERS_ROLES_EVENTS.DELETED, actorUuid ?? randomUUID(), JSON.stringify({ roleKey, actorId: actor.actorId })]);
        return true;
      });
      if (deleted) await this.authContext?.invalidateAllPermissions();
      return deleted;
    } catch (error) { mapRolesPgError(error, 'USERS.ROLES.DELETE_FAILED'); }
  }

  listUsersPaginatedAsync(filters: SecurityUsersListFilters) {
    return querySecurityUsersPaginated(this.assertReadableSource(), filters);
  }
}
