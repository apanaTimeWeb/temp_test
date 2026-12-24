// RESPONSIBILITY: Transactional PostgreSQL command repository for superadmin-navigation/navigation-shell.
// FLOW: NavigationShellService -> NavigationShellRepository -> PostgreSQL (preferences, alerts, alert_reads, user_sessions, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_NAVIGATION_SHELL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-constants/superadmin-navigation-shell-constants.js';
import { SUPERADMIN_NAVIGATION_SHELL_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-constants/superadmin-navigation-shell-events.constants.js';
import {
  NAV_SHELL_UUID_REGEX,
  appendNavShellAuditAndOutbox,
  assertNavShellDataSource,
  mapNavShellPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-helpers.js';
import { SuperadminNavigationShellReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-read.repository.js';
import type {
  NavigationShellAlertRecord,
  NavigationShellContextData,
  NavigationShellDensity,
  NavigationShellPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';
import type { NavigationShellAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-types/superadmin-navigation-shell.types.js';

export type { NavigationShellAuditMeta };

@Injectable()
export class SuperadminNavigationShellRepository {
  private readonly readRepo: SuperadminNavigationShellReadRepository;

  constructor(
    private readonly dataSource: DataSource,
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {
    this.readRepo = new SuperadminNavigationShellReadRepository(dataSource);
  }

  getContext(actorId: string, roleId: string): Promise<NavigationShellContextData> {
    return this.readRepo.getContext(actorId, roleId);
  }

  listAlerts(
    actorId: string,
    page: number,
    limit: number,
  ): Promise<{ items: NavigationShellAlertRecord[]; unreadCount: number; meta: NavigationShellPaginationMeta }> {
    return this.readRepo.listAlerts(actorId, page, limit);
  }

  async updatePreferences(
    actorId: string,
    density: NavigationShellDensity,
    meta: NavigationShellAuditMeta,
  ): Promise<{ actorId: string; density: NavigationShellDensity }> {
    const ds = assertNavShellDataSource(this.dataSource);
    if (!NAV_SHELL_UUID_REGEX.test(actorId)) {
      throw new NotFoundException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.ACTOR_NOT_PERSISTED);
    }
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_navigation_shell_preferences (actor_id, density, created_at, updated_at)
           VALUES ($1::uuid, $2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
           ON CONFLICT (actor_id)
           DO UPDATE SET density = EXCLUDED.density, updated_at = CURRENT_TIMESTAMP`,
          [actorId, density],
        );
        await appendNavShellAuditAndOutbox(
          tx,
          actorId,
          SUPERADMIN_NAVIGATION_SHELL_EVENTS.PREFERENCES_UPDATED,
          actorId,
          meta,
          { density },
        );
      });
      return { actorId, density };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }

  async markAlertRead(
    actorId: string,
    alertId: string,
    meta: NavigationShellAuditMeta,
  ): Promise<{ id: string; unread: false }> {
    const ds = assertNavShellDataSource(this.dataSource);
    if (!NAV_SHELL_UUID_REGEX.test(alertId)) {
      throw new NotFoundException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.ALERT_NOT_FOUND);
    }
    try {
      await ds.transaction(async (tx) => {
        const existing = (await tx.query(
          `SELECT id::text AS id FROM public.superadmin_navigation_shell_alerts WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
          [alertId],
        )) as Array<{ id: string }>;
        if (existing.length === 0) {
          throw new NotFoundException(SUPERADMIN_NAVIGATION_SHELL_CONSTANTS.ERROR_CODES.ALERT_NOT_FOUND);
        }
        if (NAV_SHELL_UUID_REGEX.test(actorId)) {
          await tx.query(
            `INSERT INTO public.superadmin_navigation_shell_alert_reads (alert_id, actor_id, read_at)
             VALUES ($1::uuid, $2::uuid, CURRENT_TIMESTAMP)
             ON CONFLICT (alert_id, actor_id) DO NOTHING`,
            [alertId, actorId],
          );
        }
        await appendNavShellAuditAndOutbox(tx, actorId, SUPERADMIN_NAVIGATION_SHELL_EVENTS.ALERT_READ, alertId, meta, { alertId });
      });
      return { id: alertId, unread: false };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }

  async markAllAlertsRead(actorId: string, meta: NavigationShellAuditMeta): Promise<{ markedCount: number }> {
    const ds = assertNavShellDataSource(this.dataSource);
    let markedCount = 0;
    try {
      await ds.transaction(async (tx) => {
        if (NAV_SHELL_UUID_REGEX.test(actorId)) {
          const inserted = extractReturningRows<{ alert_id: string }>(
            await tx.query(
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
            ),
          );
          markedCount = inserted.length;
        }
        await appendNavShellAuditAndOutbox(
          tx,
          actorId,
          SUPERADMIN_NAVIGATION_SHELL_EVENTS.ALERTS_READ_ALL,
          NAV_SHELL_UUID_REGEX.test(actorId) ? actorId : randomUUID(),
          meta,
          { markedCount },
        );
      });
      return { markedCount };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }

  async signOut(actorId: string, sessionId: string, meta: NavigationShellAuditMeta): Promise<{ signedOut: true }> {
    const ds = assertNavShellDataSource(this.dataSource);
    try {
      await ds.transaction(async (tx) => {
        let revoked = false;
        if (NAV_SHELL_UUID_REGEX.test(sessionId) && NAV_SHELL_UUID_REGEX.test(actorId)) {
          const rows = extractReturningRows<{ id: string }>(
            await tx.query(
              `UPDATE public.user_sessions
               SET status = 'REVOKED', revoked_at = CURRENT_TIMESTAMP, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1::uuid AND user_id = $2::uuid AND deleted_at IS NULL
               RETURNING id::text AS id`,
              [sessionId, actorId],
            ),
          );
          revoked = rows.length > 0;
        }
        await appendNavShellAuditAndOutbox(
          tx,
          actorId,
          SUPERADMIN_NAVIGATION_SHELL_EVENTS.SIGNED_OUT,
          NAV_SHELL_UUID_REGEX.test(actorId) ? actorId : randomUUID(),
          meta,
          { sessionRevoked: revoked },
        );
      });
      await this.authContext?.invalidateSession(actorId, sessionId);
      return { signedOut: true };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }
}
