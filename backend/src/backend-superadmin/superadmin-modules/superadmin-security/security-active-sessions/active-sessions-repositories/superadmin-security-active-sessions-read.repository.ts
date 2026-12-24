// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin active sessions reading/revoking authoritative public.user_sessions.
// FLOW: SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (user_sessions, audit_logs, outbox_events)

import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-events.constants.js';
import { SuperadminSecurityActiveSessionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import {
  ACTIVE_SESSION_FROM_SQL,
  ACTIVE_SESSION_PREDICATE_SQL,
  ACTIVE_SESSION_SELECT_COLUMNS,
  SUPERADMIN_SCOPE_SQL,
  UUID_REGEX,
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

  /** Lists live unexpired user sessions with scope counts and deterministic pagination. */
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
          `SELECT COUNT(*)::int AS all_count,
                  COUNT(*) FILTER (WHERE ${SUPERADMIN_SCOPE_SQL})::int AS superadmin_count,
                  COUNT(*) FILTER (WHERE NOT ${SUPERADMIN_SCOPE_SQL})::int AS library_admin_count
           FROM ${ACTIVE_SESSION_FROM_SQL}
           WHERE ${ACTIVE_SESSION_PREDICATE_SQL}`,
        ) as Promise<Array<{ all_count: number; superadmin_count: number; library_admin_count: number }>>,
        ds.query(
          `SELECT COUNT(*)::int AS total FROM ${ACTIVE_SESSION_FROM_SQL} WHERE ${whereSql}`,
          params,
        ) as Promise<Array<{ total: number }>>,
      ]);

      const total = Number(totalRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / query.limit));
      const dataParams = [...params, query.limit, offset];
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS}
         FROM ${ACTIVE_SESSION_FROM_SQL}
         WHERE ${whereSql}
         ORDER BY us.last_seen_at DESC, us.id ASC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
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

  /** Finds a single non-deleted user session by UUID. */
  async findByIdAsync(sessionId: string): Promise<ActiveSessionRecord | undefined> {
    const ds = this.assertReadableSource();
    if (!UUID_REGEX.test(sessionId.trim())) return undefined;
    try {
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS}
         FROM ${ACTIVE_SESSION_FROM_SQL}
         WHERE us.deleted_at IS NULL AND us.id = $1::uuid
         LIMIT 1`,
        [sessionId.trim()],
      )) as ActiveSessionRow[];
      return rows[0] ? mapActiveSessionRow(rows[0]) : undefined;
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.QUERY_FAILED, 'Failed to lookup active session in PostgreSQL.');
    }
  }

  /** Revokes one live unexpired user session atomically with audit/outbox; invalidates cache AFTER commit. */
  async revokeSessionAsync(sessionId: string, auditMeta: ActiveSessionAuditMeta): Promise<ActiveSessionRecord | null> {
    const ds = this.assertReadableSource();
    const cleanId = sessionId.trim();
    if (!UUID_REGEX.test(cleanId)) return null;
    let revokedRecord: ActiveSessionRecord | null = null;
    try {
      revokedRecord = await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `SELECT id::text AS session_id, user_id::text AS actor_id,
                  COALESCE(NULLIF(BTRIM(ip_address::text), ''), 'Unknown') AS ip_address,
                  COALESCE(NULLIF(BTRIM(CONCAT_WS(' / ', NULLIF(device, ''), NULLIF(browser, ''))), ''), 'Unknown') AS user_agent,
                  UPPER(COALESCE(status, 'ACTIVE')) AS status,
                  COALESCE(started_at, created_at) AS created_at,
                  location, NULL::text AS role, NULL::text AS user_label
           FROM public.user_sessions
           WHERE deleted_at IS NULL AND id = $1::uuid
             AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL
             AND (expires_at IS NULL OR expires_at > NOW())
           FOR UPDATE`,
          [cleanId],
        )) as ActiveSessionRow[];
        if (rows.length === 0) return null;

        const nextRecord: ActiveSessionRecord = { ...mapActiveSessionRow(rows[0]), status: 'REVOKED' };
        await tx.query(
          `UPDATE public.user_sessions
           SET status = 'REVOKED', revoked_at = clock_timestamp(), revision = revision + 1, updated_at = NOW()
           WHERE id = $1::uuid AND deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL`,
          [cleanId],
        );
        await appendSessionAuditAndOutbox(tx, SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSION_REVOKED, cleanId, auditMeta, { sessionId: cleanId, status: 'REVOKED', userId: nextRecord.actorId });
        return nextRecord;
      });
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.PERSIST_FAILED, 'Failed to revoke active session record in PostgreSQL.');
    }
    if (revokedRecord) await this.authContext?.invalidateSession(revokedRecord.actorId, cleanId);
    return revokedRecord;
  }

  /** Revokes all active unexpired non-current sessions atomically with audit/outbox; invalidates cache AFTER commit. */
  async revokeAllAsync(auditMeta: ActiveSessionAuditMeta): Promise<{ revokedCount: number }> {
    const ds = this.assertReadableSource();
    const excludeId = auditMeta.currentSessionId && UUID_REGEX.test(auditMeta.currentSessionId) ? auditMeta.currentSessionId : null;
    let updated: Array<{ session_id: string; user_id?: string }> = [];
    try {
      updated = await ds.transaction(async (tx) => {
        const sql = `UPDATE public.user_sessions
           SET status = 'REVOKED', revoked_at = clock_timestamp(), revision = revision + 1, updated_at = NOW()
           WHERE deleted_at IS NULL AND UPPER(COALESCE(status, '')) = 'ACTIVE' AND revoked_at IS NULL
             AND (expires_at IS NULL OR expires_at > NOW())${excludeId ? ' AND id <> $1::uuid' : ''}
           RETURNING id::text AS session_id, user_id::text AS user_id`;
        const raw = await tx.query(sql, excludeId ? [excludeId] : []);
        const rows = (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : raw) as Array<{ session_id: string; user_id?: string }>;
        await appendSessionAuditAndOutbox(tx, SUPERADMIN_SECURITY_ACTIVE_SESSIONS_EVENTS.SESSIONS_REVOKED_ALL, auditMeta.actorId || 'all-sessions', auditMeta, { revokedCount: rows.length, excludedCurrentSessionId: excludeId });
        return rows;
      });
    } catch (err) {
      throw mapActiveSessionPgError(err, ERR.PERSIST_FAILED, 'Failed to revoke all active sessions in PostgreSQL.');
    }
    if (excludeId && updated.every((r) => typeof r.user_id === 'string' && r.user_id.length > 0)) {
      await Promise.all(updated.map((r) => this.authContext?.invalidateSession(r.user_id!, r.session_id)));
    } else if (!excludeId) {
      await this.authContext?.invalidateAllSessions();
    }
    return { revokedCount: updated.length };
  }
}
