// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin active sessions (Option B: schema via TypeORM migration).
// FLOW: SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository -> PostgreSQL (superadmin_security_active_sessions_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import { Inject, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { SuperadminSecurityActiveSessionsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import type {
  ActiveSessionAuditMeta,
  ActiveSessionPageQuery,
  ActiveSessionPaginationMeta,
  ActiveSessionRecord,
  ActiveSessionScopeCounts,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ACTIVE_SESSION_SELECT_COLUMNS =
  'session_id, actor_id, ip_address, user_agent, status, created_at, location, role, user_label';

interface ActiveSessionRow {
  readonly session_id: string;
  readonly actor_id: string;
  readonly ip_address: string;
  readonly user_agent: string;
  readonly status: ActiveSessionRecord['status'];
  readonly created_at: Date | string;
  readonly location: string | null;
  readonly role: string | null;
  readonly user_label: string | null;
}

function mapActiveSessionRow(row: ActiveSessionRow): ActiveSessionRecord {
  return {
    sessionId: row.session_id,
    actorId: row.actor_id,
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    ...(row.location != null ? { location: row.location } : {}),
    ...(row.role != null ? { role: row.role } : {}),
    ...(row.user_label != null ? { user: row.user_label } : {}),
  };
}

function normalizeAuditMeta(meta: ActiveSessionAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSecurityActiveSessionsReadRepository {
  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityActiveSessionsInternalException(
      'SECURITY.ACTIVE_SESSIONS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for active sessions.',
    );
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

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    resourceId: string,
    meta: ActiveSessionAuditMeta,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'ACTIVE_SESSION', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        resourceId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(resourceId)
      ? resourceId
      : auditableActorId ?? randomUUID();

    await tx.query(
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
        operation,
        outboxAggregateId,
        JSON.stringify({ resourceId, requestId: auditMeta.requestId, ...newValue }),
      ],
    );
  }

  async findPageAsync(query: ActiveSessionPageQuery): Promise<{
    items: ActiveSessionRecord[];
    meta: ActiveSessionPaginationMeta;
    scopeCounts: ActiveSessionScopeCounts;
  }> {
    const ds = this.assertReadableSource();
    const offset = (query.page - 1) * query.limit;
    const searchTerm = query.search?.trim() ? `%${query.search.trim()}%` : null;

    const superadminExpr = `(
      LOWER(COALESCE(role, '')) LIKE '%super%'
      OR LOWER(COALESCE(user_label, '')) LIKE '%super%'
      OR LOWER(actor_id) LIKE '%super%'
    )`;

    try {
      const countsRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS all_count,
           COUNT(*) FILTER (WHERE ${superadminExpr})::int AS superadmin_count,
           COUNT(*) FILTER (WHERE NOT ${superadminExpr})::int AS library_admin_count
         FROM public.superadmin_security_active_sessions_records
         WHERE deleted_at IS NULL
           AND UPPER(status) <> 'REVOKED'`,
      )) as Array<{ all_count: number; superadmin_count: number; library_admin_count: number }>;

      const whereParts: string[] = [
        `deleted_at IS NULL`,
        `UPPER(status) <> 'REVOKED'`,
      ];
      const params: unknown[] = [];

      if (query.scope === 'superadmin') {
        whereParts.push(superadminExpr);
      } else if (query.scope === 'library_admin') {
        whereParts.push(`NOT ${superadminExpr}`);
      }

      if (searchTerm) {
        params.push(searchTerm);
        const idx = params.length;
        whereParts.push(`(
          actor_id ILIKE $${idx}
          OR COALESCE(user_label, '') ILIKE $${idx}
          OR ip_address ILIKE $${idx}
          OR user_agent ILIKE $${idx}
          OR COALESCE(location, '') ILIKE $${idx}
          OR session_id ILIKE $${idx}
        )`);
      }

      const whereSql = whereParts.join(' AND ');
      const totalRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_security_active_sessions_records WHERE ${whereSql}`,
        params,
      )) as Array<{ total: number }>;

      const total = Number(totalRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / query.limit));

      const dataParams = [...params, query.limit, offset];
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS}
         FROM public.superadmin_security_active_sessions_records
         WHERE ${whereSql}
         ORDER BY updated_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as ActiveSessionRow[];

      return {
        items: rows.map((r) => mapActiveSessionRow(r)),
        meta: {
          total,
          page: query.page,
          limit: query.limit,
          totalPages,
          hasNextPage: query.page < totalPages,
          hasPrevPage: query.page > 1,
        },
        scopeCounts: {
          all: Number(countsRows[0]?.all_count ?? 0),
          superadmin: Number(countsRows[0]?.superadmin_count ?? 0),
          libraryAdmin: Number(countsRows[0]?.library_admin_count ?? 0),
        },
      };
    } catch (err) {
      if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
      throw new SuperadminSecurityActiveSessionsInternalException(
        'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED',
        'Failed to query active sessions from PostgreSQL.',
      );
    }
  }

  async findAllAsync(): Promise<ActiveSessionRecord[]> {
    const result = await this.findPageAsync({ page: 1, limit: 100, scope: 'all' });
    return result.items;
  }

  async findByIdAsync(sessionId: string): Promise<ActiveSessionRecord | undefined> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS} FROM public.superadmin_security_active_sessions_records WHERE deleted_at IS NULL AND session_id = $1 LIMIT 1`,
        [sessionId],
      )) as ActiveSessionRow[];
      return rows[0] ? mapActiveSessionRow(rows[0]) : undefined;
    } catch (err) {
      if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
      throw new SuperadminSecurityActiveSessionsInternalException(
        'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED',
        'Failed to lookup active session in PostgreSQL.',
      );
    }
  }

  async revokeSessionAsync(
    sessionId: string,
    auditMeta: ActiveSessionAuditMeta,
  ): Promise<ActiveSessionRecord | null> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        const rows = (await tx.query(
          `SELECT ${ACTIVE_SESSION_SELECT_COLUMNS} FROM public.superadmin_security_active_sessions_records
           WHERE deleted_at IS NULL AND session_id = $1
           FOR UPDATE`,
          [sessionId],
        )) as ActiveSessionRow[];
        if (rows.length === 0) return null;

        const nextRecord: ActiveSessionRecord = {
          ...mapActiveSessionRow(rows[0]),
          status: 'REVOKED',
        };
        await tx.query(
          `UPDATE public.superadmin_security_active_sessions_records
           SET status = $2, updated_at = NOW()
           WHERE session_id = $1 AND deleted_at IS NULL`,
          [sessionId, 'REVOKED'],
        );

        await this.appendAuditAndOutbox(
          tx,
          'SECURITY.ACTIVE_SESSIONS.REVOKED',
          sessionId,
          auditMeta,
          { sessionId, status: 'REVOKED' },
        );

        await this.authContext?.invalidateSession(nextRecord.actorId, sessionId);
        return nextRecord;
      });
    } catch (err) {
      if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
      throw new SuperadminSecurityActiveSessionsInternalException(
        'SECURITY.ACTIVE_SESSIONS.PERSIST_FAILED',
        'Failed to revoke active session record in PostgreSQL.',
      );
    }
  }

  async revokeAllAsync(auditMeta: ActiveSessionAuditMeta): Promise<{ revokedCount: number }> {
    const ds = this.assertReadableSource();
    try {
      return await ds.transaction(async (tx) => {
        const updated = (await tx.query(
          `UPDATE public.superadmin_security_active_sessions_records
           SET status = 'REVOKED', updated_at = NOW()
           WHERE deleted_at IS NULL AND UPPER(status) <> 'REVOKED'
           RETURNING session_id`,
        )) as Array<{ session_id: string }>;

        await this.appendAuditAndOutbox(
          tx,
          'SECURITY.ACTIVE_SESSIONS.REVOKE_ALL',
          auditMeta.actorId || 'all-sessions',
          auditMeta,
          { revokedCount: updated.length },
        );

        await this.authContext?.invalidateAllSessions();
        return { revokedCount: updated.length };
      });
    } catch (err) {
      if (err instanceof SuperadminSecurityActiveSessionsInternalException) throw err;
      throw new SuperadminSecurityActiveSessionsInternalException(
        'SECURITY.ACTIVE_SESSIONS.PERSIST_FAILED',
        'Failed to revoke all active sessions in PostgreSQL.',
      );
    }
  }
}
