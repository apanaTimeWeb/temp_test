// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-directory (SQL filtering/pagination, safe mutations, post-commit cache invalidation, audit & outbox).
// FLOW: Services -> SuperadminUsersDirectorySearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryInternalException,
  SuperadminUsersDirectoryNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import {
  insertDirectoryAuditAndOutboxTx, syncAdminStaffForDirectoryUserTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-audit-outbox.helpers.js';
import {
  resolveAuditableActorIdTx, resolveRoleAndLibraryTx, syncMasterUserTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-provisioning.helpers.js';
import {
  UNIFIED_USERS_SUBQUERY, USERS_DIRECTORY_COLUMNS, USERS_DIRECTORY_SUMMARY_SQL,
  buildDirectoryWhereClause, escapeDirectoryLikePattern,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-query.helpers.js';
import {
  UUID_REGEX, mapDirectoryPgError, mapDirectorySummaryRow, mapDirectoryUserRow, normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-search.helpers.js';
import type {
  SuperadminDirectoryUserRecord, UsersDirectoryActorContext, UsersDirectoryKpiSummary,
  UsersDirectoryListQueryFilters, UsersDirectoryRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

@Injectable()
export class SuperadminUsersDirectorySearchRepository implements UsersDirectoryRepositoryPort {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
    @Optional() @Inject(CoreQuotaPolicyService) private readonly quotaPolicy?: CoreQuotaPolicyService,
  ) {}
  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
  }
  async allAsync(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM ${UNIFIED_USERS_SUBQUERY} ORDER BY updated_at DESC, id ASC`)) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }
  async findByIdAsync(id: string): Promise<SuperadminDirectoryUserRecord | null> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM ${UNIFIED_USERS_SUBQUERY} WHERE deleted_at IS NULL AND id = $1 LIMIT 1`, [id])) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }
  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminDirectoryUserRecord[]> {
    const ds = this.assertReadableSource();
    if (ids.length === 0) return [];
    try {
      const rows = (await ds.query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM ${UNIFIED_USERS_SUBQUERY} WHERE deleted_at IS NULL AND id = ANY($1::text[]) ORDER BY id ASC`, [ids])) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }
  async findByUsernameOrEmailAsync(username: string, email: string): Promise<SuperadminDirectoryUserRecord | null> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM ${UNIFIED_USERS_SUBQUERY} WHERE deleted_at IS NULL AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)) LIMIT 1`, [username, email])) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async listAsync(filters: UsersDirectoryListQueryFilters): Promise<{ items: readonly SuperadminDirectoryUserRecord[]; total: number; page: number; limit: number; summary: UsersDirectoryKpiSummary }> {
    const ds = this.assertReadableSource();
    const { whereClause, params } = buildDirectoryWhereClause(filters);
    const pageParams = [...params, filters.limit, (filters.page - 1) * filters.limit];
    try {
      const [countRows, summaryRows, itemRows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM ${UNIFIED_USERS_SUBQUERY} WHERE ${whereClause}`, params) as Promise<Array<{ total: number }>>,
        ds.query(USERS_DIRECTORY_SUMMARY_SQL) as Promise<Array<Record<string, unknown>>>,
        ds.query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM ${UNIFIED_USERS_SUBQUERY} WHERE ${whereClause} ORDER BY updated_at DESC, id ASC LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`, pageParams) as Promise<Array<Record<string, unknown>>>,
      ]);
      return { items: itemRows.map(mapDirectoryUserRow), total: Number(countRows[0]?.total ?? 0), page: filters.page, limit: filters.limit, summary: mapDirectorySummaryRow(summaryRows[0]) };
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  private async assertNotLastPrivilegedUserTx(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    userId: string,
    nextRole: SuperadminDirectoryUserRecord['role'] | null,
    nextStatus: SuperadminDirectoryUserRecord['status'] | null,
  ): Promise<void> {
    if (!UUID_REGEX.test(userId)) return;
    const assigned = (await tx.query(
      `SELECT LOWER(r.name) AS role_name, rua.library_id::text AS library_id
         FROM public.role_user_assignments rua
         JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
        WHERE rua.user_id = $1::uuid AND rua.deleted_at IS NULL`,
      [userId],
    )) as Array<{ role_name?: string | null; library_id?: string | null }>;
    const roles = Array.isArray(assigned) ? assigned : [];
    const losingSuperAdmin = roles.some((r) => r.role_name === 'superadmin') && (nextRole !== 'SuperAdmin' || nextStatus !== 'Active');
    if (losingSuperAdmin) {
      await tx.query(`SELECT pg_advisory_xact_lock(hashtext('users_role_guard:superadmin'))`);
      const countRows = (await tx.query(
        `SELECT COUNT(DISTINCT u.id)::int AS cnt
           FROM public.users u
           JOIN public.role_user_assignments rua ON rua.user_id = u.id AND rua.deleted_at IS NULL
           JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
          WHERE u.deleted_at IS NULL AND UPPER(u.status) = 'ACTIVE'
            AND LOWER(r.name) = 'superadmin' AND u.id <> $1::uuid`,
        [userId],
      )) as Array<{ cnt?: number | string }>;
      if (Number(countRows[0]?.cnt ?? 0) === 0) {
        throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.LAST_SUPERADMIN_PROTECTED');
      }
    }
    const adminLibIds = Array.from(
      new Set(
        roles
          .filter((r) => r.role_name === 'admin' && typeof r.library_id === 'string' && UUID_REGEX.test(r.library_id))
          .map((r) => r.library_id as string),
      ),
    );
    const losingAdmin = adminLibIds.length > 0 && (nextRole !== 'Admin' || nextStatus !== 'Active');
    if (losingAdmin) {
      for (const libId of adminLibIds) {
        await tx.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`users_role_guard:admin:${libId.toLowerCase()}`]);
        const countRows = (await tx.query(
          `SELECT COUNT(DISTINCT u.id)::int AS cnt
             FROM public.users u
             JOIN public.role_user_assignments rua ON rua.user_id = u.id AND rua.deleted_at IS NULL
             JOIN public.roles r ON r.id = rua.role_id AND r.deleted_at IS NULL
            WHERE u.deleted_at IS NULL AND UPPER(u.status) = 'ACTIVE'
              AND LOWER(r.name) = 'admin' AND rua.library_id = $2::uuid AND u.id <> $1::uuid`,
          [userId, libId],
        )) as Array<{ cnt?: number | string }>;
        if (Number(countRows[0]?.cnt ?? 0) === 0) {
          throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.LAST_LIBRARY_ADMIN_PROTECTED');
        }
      }
    }
  }

  async saveWithAuditAsync(params: { record: SuperadminDirectoryUserRecord; operation: 'CREATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS'; actor: UsersDirectoryActorContext; passwordHash?: string; isTemporaryPassword?: boolean }): Promise<void> {
    const ds = this.assertReadableSource();
    const { record } = params;
    const meta = normalizeAuditMeta(params.actor);
    const validLibraryId = record.libraryId && UUID_REGEX.test(record.libraryId) ? record.libraryId : null;
    const isTempPwd = Boolean(params.isTemporaryPassword ?? record.isTemporaryPassword ?? false);
    try {
      await ds.transaction(async (tx) => {
        if (params.operation === 'CREATE_DIRECTORY_USER') {
          if (this.quotaPolicy && validLibraryId && record.role === 'Admin') {
            await this.quotaPolicy.assertCanCreate({ executor: tx, libraryId: validLibraryId, resource: 'ADMINS', delta: 1 });
          }
          const inserted = (await tx.query(
            `INSERT INTO public.superadmin_users_directory_records (id, username, email, display_name, phone, role, library_id, branch, two_factor, status, is_temporary_password, last_login_at, updated_at, deleted_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7::uuid, $8, $9, $10, $11, $12::timestamptz, NOW(), NULL) ON CONFLICT (id) DO NOTHING RETURNING id`,
            [record.id, record.username, record.email, record.name, record.phone ?? null, record.role, validLibraryId, record.branch, record.twoFactor, record.status, isTempPwd, record.lastLoginAt ?? null],
          )) as Array<{ id: string }>;
          if (inserted.length === 0) throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
        } else {
          const existingCore = (await tx.query(`SELECT id::text AS id FROM public.users WHERE deleted_at IS NULL AND id = $1::uuid FOR UPDATE`, [UUID_REGEX.test(record.id) ? record.id : '00000000-0000-0000-0000-000000000000'])) as Array<{ id: string }>;
          if (existingCore.length === 0) throw new SuperadminUsersDirectoryNotFoundException(record.id);
          await this.assertNotLastPrivilegedUserTx(tx, record.id, record.role, record.status);
          await tx.query(
            `INSERT INTO public.superadmin_users_directory_records (id, username, email, display_name, phone, role, library_id, branch, two_factor, status, is_temporary_password, last_login_at, updated_at, deleted_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7::uuid, $8, $9, $10, $11, $12::timestamptz, NOW(), NULL)
             ON CONFLICT (id) DO UPDATE SET username=EXCLUDED.username, email=EXCLUDED.email, display_name=EXCLUDED.display_name, phone=EXCLUDED.phone, role=EXCLUDED.role, library_id=EXCLUDED.library_id, branch=EXCLUDED.branch, two_factor=EXCLUDED.two_factor, status=EXCLUDED.status, is_temporary_password=EXCLUDED.is_temporary_password, last_login_at=COALESCE(EXCLUDED.last_login_at, public.superadmin_users_directory_records.last_login_at), updated_at=NOW(), deleted_at=NULL`,
            [record.id, record.username, record.email, record.name, record.phone ?? null, record.role, validLibraryId, record.branch, record.twoFactor, record.status, isTempPwd, record.lastLoginAt ?? null],
          );
        }
        const masterUserId = await syncMasterUserTx(tx, record, params.passwordHash, params.isTemporaryPassword);
        if (params.operation !== 'CREATE_DIRECTORY_USER' && record.status === 'Active') {
          await tx.query(`UPDATE public.superadmin_security_account_locks SET locked = false, updated_at = NOW() WHERE user_id = $1 AND locked = true`, [masterUserId ?? record.id]);
        }
        const resolvedLibId = await resolveRoleAndLibraryTx(tx, record, masterUserId);
        await syncAdminStaffForDirectoryUserTx(tx, record, masterUserId, resolvedLibId);
        const actorUuid = await resolveAuditableActorIdTx(tx, params.actor.actorId);
        await insertDirectoryAuditAndOutboxTx(tx, {
          actor: params.actor, actorUuid, meta, operation: params.operation, resourceId: record.id,
          aggregateId: UUID_REGEX.test(record.id) ? record.id : actorUuid ?? randomUUID(),
          newValue: { userId: record.id, username: record.username, role: record.role, status: record.status, branch: record.branch },
          outboxPayload: { userId: record.id, actorId: params.actor.actorId, operation: params.operation },
        });
      });
      if (UUID_REGEX.test(record.id)) await this.authContext?.invalidateUser(record.id);
      else await this.authContext?.invalidateAllPermissions();
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.PERSIST_FAILED'); }
  }

  async updateByIdAsync(id: string, patch: Partial<Pick<SuperadminDirectoryUserRecord, 'name' | 'username' | 'email' | 'role' | 'branch' | 'twoFactor' | 'status'>>, actor: UsersDirectoryActorContext, operation: 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS'): Promise<SuperadminDirectoryUserRecord | undefined> {
    const existing = await this.findByIdAsync(id);
    if (!existing) return undefined;
    const updated: SuperadminDirectoryUserRecord = Object.freeze({ ...existing, ...patch, updatedAt: new Date().toISOString() });
    await this.saveWithAuditAsync({ record: updated, operation, actor });
    return updated;
  }

  async softDeleteByIdAsync(id: string, actor: UsersDirectoryActorContext): Promise<SuperadminDirectoryUserRecord | undefined> {
    const ds = this.assertReadableSource();
    const meta = normalizeAuditMeta(actor);
    const isUuid = UUID_REGEX.test(id);
    try {
      const outcome = await ds.transaction(async (tx) => {
        const coreRows = isUuid
          ? ((await tx.query(`SELECT id::text AS id, display_name, username, email, phone, status, updated_at FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`, [id])) as Array<Record<string, unknown>>)
          : [];
        const existing = coreRows[0] ? mapDirectoryUserRow({ ...coreRows[0], role: 'Admin', branch: 'Platform', two_factor: false }) : undefined;
        if (!existing) return undefined;
        await this.assertNotLastPrivilegedUserTx(tx, id, null, null);
        await tx.query(`UPDATE public.users SET status = 'SUSPENDED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [id]);
        await tx.query(`UPDATE public.superadmin_users_directory_records SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL`, [id]);
        await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND status = 'ACTIVE'`, [id]);
        await tx.query(`UPDATE public.role_user_assignments SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL`, [id]);
        await tx.query(`UPDATE public.admin_staff SET status = 'DEACTIVATED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE deleted_at IS NULL AND (master_user_id = $1::uuid OR LOWER(email) = LOWER($2))`, [id, existing.email]);
        const actorUuid = await resolveAuditableActorIdTx(tx, actor.actorId);
        await insertDirectoryAuditAndOutboxTx(tx, {
          actor, actorUuid, meta, operation: 'DELETE_DIRECTORY_USER', resourceId: existing.id, aggregateId: existing.id,
          oldValue: { userId: existing.id, username: existing.username, role: existing.role, status: existing.status },
          newValue: { deleted: true },
          outboxPayload: { userId: existing.id, actorId: actor.actorId, operation: 'DELETE_DIRECTORY_USER' },
        });
        return { deletedUserUuid: id, record: Object.freeze({ ...existing, status: 'Suspended' as const, updatedAt: new Date().toISOString() }) };
      });
      if (!outcome) return undefined;
      await this.authContext?.invalidateUser(outcome.deletedUserUuid);
      return outcome.record;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.DELETE_FAILED'); }
  }

  async recordWhatsappDispatchAsync(params: { actor: UsersDirectoryActorContext; eligibleUserIds: readonly string[]; skippedCount: number; messageLength: number }): Promise<void> {
    const ds = this.assertReadableSource();
    const meta = normalizeAuditMeta(params.actor);
    try {
      await ds.transaction(async (tx) => {
        const actorUuid = await resolveAuditableActorIdTx(tx, params.actor.actorId);
        const campaignId = randomUUID();
        await insertDirectoryAuditAndOutboxTx(tx, {
          actor: params.actor, actorUuid, meta, operation: 'BULK_WHATSAPP_DISPATCH', resourceId: campaignId,
          aggregateId: actorUuid ?? campaignId,
          newValue: { dispatchedCount: params.eligibleUserIds.length, skippedCount: params.skippedCount, messageLength: params.messageLength },
          outboxPayload: { campaignId, eligibleUserIds: params.eligibleUserIds, actorId: params.actor.actorId },
        });
      });
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.WHATSAPP_AUDIT_FAILED'); }
  }

  async listLibrariesAsync(search?: string): Promise<ReadonlyArray<{ id: string; name: string; code: string; city: string }>> {
    try {
      const q = search?.trim() ?? '';
      const params: unknown[] = q ? [`%${escapeDirectoryLikePattern(q)}%`] : [];
      const whereSearch = q ? `AND (name ILIKE $1 ESCAPE '\\' OR code ILIKE $1 ESCAPE '\\' OR city ILIKE $1 ESCAPE '\\')` : '';
      const rows = (await this.assertReadableSource().query(`SELECT id::text AS id, name, code, COALESCE(city, '') AS city FROM public.libraries WHERE deleted_at IS NULL ${whereSearch} ORDER BY name ASC, id ASC LIMIT 100`, params)) as Array<{ id: unknown; name: unknown; code: unknown; city: unknown }>;
      return rows.map((r) => ({ id: String(r.id ?? ''), name: String(r.name ?? ''), code: String(r.code ?? ''), city: String(r.city ?? '') }));
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.LIBRARIES_QUERY_FAILED'); }
  }
}
