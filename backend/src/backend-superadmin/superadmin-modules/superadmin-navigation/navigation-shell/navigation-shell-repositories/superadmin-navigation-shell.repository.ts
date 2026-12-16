// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-navigation/navigation-shell.
// FLOW: NavigationShellService -> NavigationShellRepository -> PostgreSQL (users, user_sessions, navigation_shell tables, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';

import {
  Inject,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import type {
  NavigationShellAlertRecord,
  NavigationShellAlertTone,
  NavigationShellContextData,
  NavigationShellDensity,
  NavigationShellPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface NavigationShellAuditMeta {
  readonly requestId: string;
  readonly roleId: string;
  readonly ipAddress: string;
}

function normalizeTone(raw: unknown): NavigationShellAlertTone {
  return raw === 'success' || raw === 'danger' || raw === 'warning' || raw === 'primary'
    ? raw
    : 'primary';
}

function normalizeAuditMeta(meta: NavigationShellAuditMeta): {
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
export class SuperadminNavigationShellRepository {
  constructor(
    private readonly dataSource: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  private assertInitialized(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new ServiceUnavailableException('POSTGRESQL_DATA_SOURCE_UNAVAILABLE');
    }
    return this.dataSource;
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
    actorId: string,
    operation: string,
    aggregateId: string,
    meta: NavigationShellAuditMeta,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, actorId);
    const auditMeta = normalizeAuditMeta(meta);

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'NAVIGATION_SHELL', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        aggregateId,
        auditMeta.requestId,
        JSON.stringify(newValue),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = UUID_REGEX.test(aggregateId)
      ? aggregateId
      : UUID_REGEX.test(actorId)
        ? actorId
        : randomUUID();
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
        JSON.stringify({ aggregateId, requestId: auditMeta.requestId, ...newValue }),
      ],
    );
  }

  async getContext(actorId: string, roleId: string): Promise<NavigationShellContextData> {
    const ds = this.assertInitialized();
    const isUuid = UUID_REGEX.test(actorId);

    const userRows = isUuid
      ? ((await ds.query(
          `SELECT id::text AS id, display_name, email, status
           FROM public.users
           WHERE id = $1::uuid AND deleted_at IS NULL
           LIMIT 1`,
          [actorId],
        )) as Array<{ id: string; display_name: string; email: string; status: string }>)
      : [];

    const prefRows = isUuid
      ? ((await ds.query(
          `SELECT density FROM public.superadmin_navigation_shell_preferences WHERE actor_id = $1::uuid LIMIT 1`,
          [actorId],
        )) as Array<{ density: string }>)
      : [];

    const alertsPage = await this.listAlerts(actorId, 1, 10);

    return {
      actorId,
      name: userRows[0]?.display_name || 'Super Admin',
      email: userRows[0]?.email || '',
      role: roleId || 'SUPERADMIN',
      status: userRows[0]?.status || 'ACTIVE',
      density: prefRows[0]?.density === 'compact' ? 'compact' : 'comfortable',
      unreadAlertsCount: alertsPage.unreadCount,
      alerts: alertsPage.items,
    };
  }

  async listAlerts(
    actorId: string,
    page: number,
    limit: number,
  ): Promise<{ items: NavigationShellAlertRecord[]; unreadCount: number; meta: NavigationShellPaginationMeta }> {
    const ds = this.assertInitialized();
    const isUuid = UUID_REGEX.test(actorId);
    const offset = (page - 1) * limit;

    const countRows = isUuid
      ? ((await ds.query(
          `SELECT
             COUNT(*)::int AS total,
             COUNT(*) FILTER (WHERE r.alert_id IS NULL)::int AS unread_count
           FROM public.superadmin_navigation_shell_alerts a
           LEFT JOIN public.superadmin_navigation_shell_alert_reads r
             ON r.alert_id = a.id AND r.actor_id = $1::uuid
           WHERE a.deleted_at IS NULL`,
          [actorId],
        )) as Array<{ total: number; unread_count: number }>)
      : ((await ds.query(
          `SELECT COUNT(*)::int AS total, COUNT(*)::int AS unread_count
           FROM public.superadmin_navigation_shell_alerts a
           WHERE a.deleted_at IS NULL`,
        )) as Array<{ total: number; unread_count: number }>);

    const total = Number(countRows[0]?.total ?? 0);
    const unreadCount = Number(countRows[0]?.unread_count ?? 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const rows = isUuid
      ? ((await ds.query(
          `SELECT
             a.id::text AS id,
             a.title,
             a.description,
             a.tone,
             a.link,
             a.created_at,
             (r.alert_id IS NULL) AS unread
           FROM public.superadmin_navigation_shell_alerts a
           LEFT JOIN public.superadmin_navigation_shell_alert_reads r
             ON r.alert_id = a.id AND r.actor_id = $1::uuid
           WHERE a.deleted_at IS NULL
           ORDER BY a.created_at DESC
           LIMIT $2 OFFSET $3`,
          [actorId, limit, offset],
        )) as Array<{
          id: string;
          title: string;
          description: string;
          tone: string;
          link: string | null;
          created_at: Date | string;
          unread: boolean;
        }>)
      : ((await ds.query(
          `SELECT
             a.id::text AS id,
             a.title,
             a.description,
             a.tone,
             a.link,
             a.created_at,
             true AS unread
           FROM public.superadmin_navigation_shell_alerts a
           WHERE a.deleted_at IS NULL
           ORDER BY a.created_at DESC
           LIMIT $1 OFFSET $2`,
          [limit, offset],
        )) as Array<{
          id: string;
          title: string;
          description: string;
          tone: string;
          link: string | null;
          created_at: Date | string;
          unread: boolean;
        }>);

    return {
      items: rows.map((row) => ({
        id: row.id,
        title: row.title,
        description: row.description,
        time: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
        tone: normalizeTone(row.tone),
        unread: Boolean(row.unread),
        ...(row.link ? { link: row.link } : {}),
      })),
      unreadCount,
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }

  async updatePreferences(
    actorId: string,
    density: NavigationShellDensity,
    meta: NavigationShellAuditMeta,
  ): Promise<{ actorId: string; density: NavigationShellDensity }> {
    const ds = this.assertInitialized();
    if (!UUID_REGEX.test(actorId)) {
      throw new NotFoundException('NAVIGATION.SHELL.ACTOR_NOT_PERSISTED');
    }

    await ds.transaction(async (tx) => {
      await tx.query(
        `INSERT INTO public.superadmin_navigation_shell_preferences (actor_id, density, created_at, updated_at)
         VALUES ($1::uuid, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
         ON CONFLICT (actor_id)
         DO UPDATE SET density = EXCLUDED.density, updated_at = CURRENT_TIMESTAMP`,
        [actorId, density],
      );
      await this.appendAuditAndOutbox(
        tx,
        actorId,
        'NAVIGATION.SHELL.PREFERENCES_UPDATED',
        actorId,
        meta,
        { density },
      );
    });

    return { actorId, density };
  }

  async markAlertRead(
    actorId: string,
    alertId: string,
    meta: NavigationShellAuditMeta,
  ): Promise<{ id: string; unread: false }> {
    const ds = this.assertInitialized();
    if (!UUID_REGEX.test(alertId)) {
      throw new NotFoundException('NAVIGATION.SHELL.ALERT_NOT_FOUND');
    }

    await ds.transaction(async (tx) => {
      const existing = (await tx.query(
        `SELECT id::text AS id FROM public.superadmin_navigation_shell_alerts WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [alertId],
      )) as Array<{ id: string }>;
      if (existing.length === 0) {
        throw new NotFoundException('NAVIGATION.SHELL.ALERT_NOT_FOUND');
      }

      if (UUID_REGEX.test(actorId)) {
        await tx.query(
          `INSERT INTO public.superadmin_navigation_shell_alert_reads (alert_id, actor_id, read_at)
           VALUES ($1::uuid, $2::uuid, CURRENT_TIMESTAMP)
           ON CONFLICT (alert_id, actor_id) DO NOTHING`,
          [alertId, actorId],
        );
      }

      await this.appendAuditAndOutbox(
        tx,
        actorId,
        'NAVIGATION.SHELL.ALERT_READ',
        alertId,
        meta,
        { alertId },
      );
    });

    return { id: alertId, unread: false };
  }

  async markAllAlertsRead(
    actorId: string,
    meta: NavigationShellAuditMeta,
  ): Promise<{ markedCount: number }> {
    const ds = this.assertInitialized();
    let markedCount = 0;

    await ds.transaction(async (tx) => {
      if (UUID_REGEX.test(actorId)) {
        const inserted = (await tx.query(
          `INSERT INTO public.superadmin_navigation_shell_alert_reads (alert_id, actor_id, read_at)
           SELECT a.id, $1::uuid, CURRENT_TIMESTAMP
           FROM public.superadmin_navigation_shell_alerts a
           WHERE a.deleted_at IS NULL
             AND NOT EXISTS (
               SELECT 1 FROM public.superadmin_navigation_shell_alert_reads r
               WHERE r.alert_id = a.id AND r.actor_id = $1::uuid
             )
           RETURNING alert_id::text AS alert_id`,
          [actorId],
        )) as Array<{ alert_id: string }>;
        markedCount = inserted.length;
      }

      await this.appendAuditAndOutbox(
        tx,
        actorId,
        'NAVIGATION.SHELL.ALERTS_READ_ALL',
        UUID_REGEX.test(actorId) ? actorId : randomUUID(),
        meta,
        { markedCount },
      );
    });

    return { markedCount };
  }

  async signOut(
    actorId: string,
    sessionId: string,
    meta: NavigationShellAuditMeta,
  ): Promise<{ signedOut: true }> {
    const ds = this.assertInitialized();

    await ds.transaction(async (tx) => {
      let revoked = false;
      if (UUID_REGEX.test(sessionId) && UUID_REGEX.test(actorId)) {
        const rows = (await tx.query(
          `UPDATE public.user_sessions
           SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL
           RETURNING id::text AS id`,
          [sessionId, actorId],
        )) as Array<{ id: string }>;
        revoked = rows.length > 0;
      }

      await this.appendAuditAndOutbox(
        tx,
        actorId,
        'NAVIGATION.SHELL.SIGNED_OUT',
        UUID_REGEX.test(actorId) ? actorId : randomUUID(),
        meta,
        { sessionRevoked: revoked },
      );
    });

    await this.authContext?.invalidateSession(actorId, sessionId);

    return { signedOut: true };
  }
}
