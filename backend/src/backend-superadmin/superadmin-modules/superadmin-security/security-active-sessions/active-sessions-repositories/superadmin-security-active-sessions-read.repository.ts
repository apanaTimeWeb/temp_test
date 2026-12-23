// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin active sessions (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (superadmin_security_active_sessions_records, audit_logs, outbox_events)

import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-events.constants.js';
import { SuperadminSecurityActiveSessionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import {
  ACTIVE_SESSION_SELECT_COLUMNS,
  SUPERADMIN_SCOPE_SQL,
  appendSessionAuditAndOutbox,
  buildActiveSessionWhere,
  mapActiveSessionPgError,
  mapActiveSessionRow,
  type ActiveSessionRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-helpers.js';

import type {
  ActiveSessionAuditMeta,
  ActiveSessionPageQuery,
  ActiveSessionPaginationMeta,
  ActiveSessionRecord,
  ActiveSessionScopeCounts,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

const ERR = SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS.ERROR_CODES;

@Injectable()
export class SuperadminSecurityActiveSessionsReadRepository {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminSecurityActiveSessionsInternalException(
      ERR.DATASOURCE_UNAVAILABLE,
      'Authoritative PostgreSQL DataSource is not initialized for active sessions.',
    );
  }

  /** Lists active sessions with scope counts and deterministic pagination. */
  async findPageAsync(query: ActiveSessionPageQuery): Promise<{
    items: ActiveSessionRecord[];
    meta: ActiveSessionPaginationMeta;
    scopeCounts: ActiveSessionScopeCounts;
  }> {
    const ds = this.assertReadableSource();
    const offset = (query.page - 1) * query.limit;
    const { whereSql, params } = buildActiveSessionWhere(query);

    try {
      const [countsRows, totalRows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS all_count, COUNT(*) FILTER (WHERE ${SUPERADMIN_SCOPE_SQL})::int AS superadmin_count, COUNT(*) FILTER (WHERE NOT ${SUPERADMIN_SCOPE_SQL})::int AS library_admin_count FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND UPPER(status) <> 'REVOKED'`,
        ) as Promise<Array<{ all_count: number; superadmin_count: number; library_admin_count: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_security_active_sessions_records WHERE ${whereSql}`,
          params,
        ) as Promise<Array<{ total: number }>>,
      ]);

      const total = Number(totalRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const dataParams = [...params, query.limit, offset];
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS} FROM public.superadmin_security_active_sessions_records WHERE ${whereSql} ORDER BY updated_at DESC, session_id ASC LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as ActiveSessionRow[];

      return {
        items: rows.map((r) => mapActiveSessionRow(r)),
        meta: { total, page: query.page, limit: query.limit, totalPages, hasNextPage: query.page < totalPages, hasPrevPage: query.page > 1 },
        scopeCounts: {
          all: Number(countsRows[0]?.all_count ?? 0),
          superadmin: Number(countsRows[0]?.superadmin_count ?? 0),
          libraryAdmin: Number(countsRows[0]?.library_admin_count ?? 0),
        },
      };
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.QUERY_FAILED, 'Failed to query active sessions from PostgreSQL.');
    }
  }

  /** Lists the first 100 active sessions. */
  async findAllAsync(): Promise<ActiveSessionRecord[]> {
    return (await this.findPageAsync({ page: 1, limit: 100, scope: 'all' })).items;
  }

  /** Finds a single non-deleted session by ID. */
  async findByIdAsync(sessionId: string): Promise<ActiveSessionRecord | undefined> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS} FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND session_id = $1 LIMIT 1`,
        [sessionId],
      )) as ActiveSessionRow[];
      return rows[0] ? mapActiveSessionRow(rows[0]) : undefined;
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.QUERY_FAILED, 'Failed to lookup active session in PostgreSQL.');
    }
  }

  /** Revokes one session atomically with audit/outbox; invalidates cache AFTER commit. */
  async revokeSessionAsync(sessionId: string, auditMeta: ActiveSessionAuditMeta): Promise<ActiveSessionRecord | null> {
    const ds = this.assertReadableSource();
    let revokedRecord: ActiveSessionRecord | null = null;
    try {
      revokedRecord = await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS} FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND session_id = $1 FOR UPDATE`,
          [sessionId],
        )) as ActiveSessionRow[];
        if (rows.length === 0) return null;

        const nextRecord: ActiveSessionRecord = { ...mapActiveSessionRow(rows[0]), status: 'REVOKED' };
        await tx.query(
          `UPDATE public.superadmin_security_active_sessions_records SET status = $2, updated_at = NOW() WHERE session_id = $1 AND deleted_at IS NULL`,
          [sessionId, 'REVOKED'],
        );
        await appendSessionAuditAndOutbox(tx, SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSION_REVOKED, sessionId, auditMeta, { sessionId, status: 'REVOKED' });
        return nextRecord;
      });
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.PERSIST_FAILED, 'Failed to revoke active session record in PostgreSQL.');
    }
    if (revokedRecord) await this.authContext?.invalidateSession(revokedRecord.actorId, sessionId);
    return revokedRecord;
  }

  /** Revokes all active sessions atomically with audit/outbox; invalidates cache AFTER commit. */
  async revokeAllAsync(auditMeta: ActiveSessionAuditMeta): Promise<{ revokedCount: number }> {
    const ds = this.assertReadableSource();
    let result: { revokedCount: number };
    try {
      result = await ds.transaction(async (tx) => {
        const raw = await tx.query(
          `UPDATE public.superadmin_security_active_sessions_records SET status = 'REVOKED', updated_at = NOW() WHERE deleted_at IS NULL AND UPPER(status) <> 'REVOKED' RETURNING session_id`,
        );
        const updated = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ session_id: string }>;
        await appendSessionAuditAndOutbox(tx, SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSIONS_REVOKED_ALL, auditMeta.actorId || 'all-sessions', auditMeta, { revokedCount: updated.length });
        return { revokedCount: updated.length };
      });
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.PERSIST_FAILED, 'Failed to revoke all active sessions in PostgreSQL.');
    }
    await this.authContext?.invalidateAllSessions();
    return result;
  }
}
