// RESPONSIBILITY: Fail-closed PostgreSQL repository for users-directory (SQL filtering/pagination, safe mutations, post-commit cache invalidation, audit & outbox).
// FLOW: Services -> SuperadminUsersDirectorySearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import {
  SuperadminUsersDirectoryConflictException,
  SuperadminUsersDirectoryInternalException,
  SuperadminUsersDirectoryNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-exceptions/superadmin-users-directory-exceptions.js';
import {
  insertDirectoryAuditAndOutboxTx, resolveAuditableActorIdTx, resolveRoleAndLibraryTx,
  syncAdminStaffForDirectoryUserTx, syncMasterUserTx,
} from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-repositories/superadmin-users-directory-provisioning.helpers.js';
import {
  USERS_DIRECTORY_COLUMNS, USERS_DIRECTORY_SUMMARY_SQL, UUID_REGEX, buildDirectoryWhereClause,
  escapeDirectoryLikePattern, mapDirectoryPgError, mapDirectorySummaryRow, mapDirectoryUserRow, normalizeAuditMeta,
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
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsersDirectoryInternalException('USERS.DIRECTORY.DATASOURCE_UNAVAILABLE');
  }

  async allAsync(): Promise<readonly SuperadminDirectoryUserRecord[]> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id ASC`)) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async findByIdAsync(id: string): Promise<SuperadminDirectoryUserRecord | null> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`, [id])) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async findByIdsAsync(ids: readonly string[]): Promise<readonly SuperadminDirectoryUserRecord[]> {
    const ds = this.assertReadableSource();
    if (ids.length === 0) return [];
    try {
      const rows = (await ds.query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND id = ANY($1::text[]) ORDER BY id ASC`, [ids])) as Array<Record<string, unknown>>;
      return rows.map(mapDirectoryUserRow);
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async findByUsernameOrEmailAsync(username: string, email: string): Promise<SuperadminDirectoryUserRecord | null> {
    try {
      const rows = (await this.assertReadableSource().query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE deleted_at IS NULL AND (LOWER(username) = LOWER($1) OR LOWER(email) = LOWER($2)) LIMIT 1`, [username, email])) as Array<Record<string, unknown>>;
      return rows[0] ? mapDirectoryUserRow(rows[0]) : null;
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async listAsync(filters: UsersDirectoryListQueryFilters): Promise<{ items: readonly SuperadminDirectoryUserRecord[]; total: number; page: number; limit: number; summary: UsersDirectoryKpiSummary }> {
    const ds = this.assertReadableSource();
    const { whereClause, params } = buildDirectoryWhereClause(filters);
    const pageParams = [...params, filters.limit, (filters.page - 1) * filters.limit];
    try {
      const [countRows, summaryRows, itemRows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_users_directory_records WHERE ${whereClause}`, params) as Promise<Array<{ total: number }>>,
        ds.query(USERS_DIRECTORY_SUMMARY_SQL) as Promise<Array<Record<string, unknown>>>,
        ds.query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE ${whereClause} ORDER BY updated_at DESC, id ASC LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`, pageParams) as Promise<Array<Record<string, unknown>>>,
      ]);
      return { items: itemRows.map(mapDirectoryUserRow), total: Number(countRows[0]?.total ?? 0), page: filters.page, limit: filters.limit, summary: mapDirectorySummaryRow(summaryRows[0]) };
    } catch (error) { mapDirectoryPgError(error, 'USERS.DIRECTORY.QUERY_FAILED'); }
  }

  async saveWithAuditAsync(params: { record: SuperadminDirectoryUserRecord; operation: 'CREATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER' | 'UPDATE_DIRECTORY_USER_STATUS'; actor: UsersDirectoryActorContext; passwordHash?: string; isTemporaryPassword?: boolean }): Promise<void> {
    const ds = this.assertReadableSource();
    const { record } = params;
    const meta = normalizeAuditMeta(params.actor);
    const validLibraryId = record.libraryId && UUID_REGEX.test(record.libraryId) ? record.libraryId : null;
    try {
      await ds.transaction(async (tx) => {
        if (params.operation === 'CREATE_DIRECTORY_USER') {
          const inserted = (await tx.query(
            `INSERT INTO public.superadmin_users_directory_records (id, username, email, display_name, phone, role, library_id, branch, two_factor, status, is_temporary_password, last_login_at, updated_at, deleted_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7::uuid, $8, $9, $10, $11, $12::timestamptz, NOW(), NULL) ON CONFLICT (id) DO NOTHING RETURNING id`,
            [record.id, record.username, record.email, record.name, record.phone ?? null, record.role, validLibraryId, record.branch, record.twoFactor, record.status, Boolean(params.isTemporaryPassword ?? record.isTemporaryPassword ?? false), record.lastLoginAt ?? null],
          )) as Array<{ id: string }>;
          if (inserted.length === 0) throw new SuperadminUsersDirectoryConflictException('USERS.DIRECTORY.DUPLICATE_USER');
        } else {
          const updatedRaw = await tx.query(
            `UPDATE public.superadmin_users_directory_records SET username=$2, email=$3, display_name=$4, phone=$5, role=$6, library_id=$7::uuid, branch=$8, two_factor=$9, status=$10, is_temporary_password=$11, last_login_at=COALESCE($12::timestamptz, last_login_at), updated_at=NOW() WHERE id=$1 AND deleted_at IS NULL RETURNING id`,
            [record.id, record.username, record.email, record.name, record.phone ?? null, record.role, validLibraryId, record.branch, record.twoFactor, record.status, Boolean(params.isTemporaryPassword ?? record.isTemporaryPassword ?? false), record.lastLoginAt ?? null],
          );
          const updated = (Array.isArray(updatedRaw) && Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;
          if (updated.length === 0) throw new SuperadminUsersDirectoryNotFoundException(record.id);
        }
        const masterUserId = await syncMasterUserTx(tx, record, params.passwordHash, params.isTemporaryPassword);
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
    try {
      const outcome = await ds.transaction(async (tx) => {
        const currentRows = (await tx.query(`SELECT ${USERS_DIRECTORY_COLUMNS} FROM public.superadmin_users_directory_records WHERE id = $1 AND deleted_at IS NULL FOR UPDATE`, [id])) as Array<Record<string, unknown>>;
        const existing = currentRows[0] ? mapDirectoryUserRow(currentRows[0]) : undefined;
        if (!existing) return undefined;
        await tx.query(`UPDATE public.superadmin_users_directory_records SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL`, [id]);
        let deletedUserUuid: string | null = UUID_REGEX.test(id) ? id : null;
        if (deletedUserUuid) {
          await tx.query(`UPDATE public.users SET status = 'SUSPENDED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1::uuid AND deleted_at IS NULL`, [deletedUserUuid]);
        } else {
          const emailRaw = await tx.query(`UPDATE public.users SET status = 'SUSPENDED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE LOWER(email) = LOWER($1) AND deleted_at IS NULL RETURNING id::text AS id`, [existing.email]);
          const emailRows = (Array.isArray(emailRaw) && Array.isArray(emailRaw[0]) ? emailRaw[0] : emailRaw) as Array<{ id: string }>;
          deletedUserUuid = emailRows[0]?.id ?? null;
        }
        if (deletedUserUuid) {
          await tx.query(`UPDATE public.user_sessions SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND status = 'ACTIVE'`, [deletedUserUuid]);
          await tx.query(`UPDATE public.role_user_assignments SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1::uuid AND deleted_at IS NULL`, [deletedUserUuid]);
        }
        await tx.query(`UPDATE public.admin_staff SET status = 'DEACTIVATED', deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE deleted_at IS NULL AND (($1::uuid IS NOT NULL AND master_user_id = $1::uuid) OR LOWER(email) = LOWER($2))`, [deletedUserUuid, existing.email]);
        const actorUuid = await resolveAuditableActorIdTx(tx, actor.actorId);
        await insertDirectoryAuditAndOutboxTx(tx, {
          actor, actorUuid, meta, operation: 'DELETE_DIRECTORY_USER', resourceId: existing.id,
          aggregateId: UUID_REGEX.test(existing.id) ? existing.id : actorUuid ?? randomUUID(),
          oldValue: { userId: existing.id, username: existing.username, role: existing.role, status: existing.status },
          newValue: { deleted: true },
          outboxPayload: { userId: existing.id, actorId: actor.actorId, operation: 'DELETE_DIRECTORY_USER' },
        });
        return { deletedUserUuid, record: Object.freeze({ ...existing, status: 'Suspended' as const, updatedAt: new Date().toISOString() }) };
      });
      if (!outcome) return undefined;
      if (outcome.deletedUserUuid) await this.authContext?.invalidateUser(outcome.deletedUserUuid);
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
