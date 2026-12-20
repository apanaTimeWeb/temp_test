// RESPONSIBILITY: Read-only PostgreSQL queries for navigation-shell context and paginated alerts.
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

import {
  buildAlertsPaginationMeta,
  normalizeAlertTone,
  normalizeShellDensity,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-domain/superadmin-navigation-shell.domain.js';
import {
  NAV_SHELL_UUID_REGEX,
  assertNavShellDataSource,
  mapNavShellPgError,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-repositories/superadmin-navigation-shell-helpers.js';
import type {
  NavigationShellAlertRecord,
  NavigationShellContextData,
  NavigationShellPaginationMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-navigation/navigation-shell/navigation-shell-dto/superadmin-navigation-shell.dto.js';

interface AlertDbRow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly tone: string;
  readonly link: string | null;
  readonly created_at: Date | string;
  readonly unread: boolean;
}

@Injectable()
export class SuperadminNavigationShellReadRepository {
  constructor(private readonly dataSource: DataSource) {}

  async getContext(actorId: string, roleId: string): Promise<NavigationShellContextData> {
    const ds = assertNavShellDataSource(this.dataSource);
    const isUuid = NAV_SHELL_UUID_REGEX.test(actorId);
    try {
      const [userRows, prefRows, alertsPage] = await Promise.all([
        isUuid
          ? (ds.query(
              `SELECT id::text AS id, display_name, email, status
               FROM public.users
               WHERE id = $1::uuid AND deleted_at IS NULL
               LIMIT 1`,
              [actorId],
            ) as Promise<Array<{ id: string; display_name: string; email: string; status: string }>>)
          : Promise.resolve([]),
        isUuid
          ? (ds.query(
              `SELECT density FROM public.superadmin_navigation_shell_preferences WHERE actor_id = $1::uuid LIMIT 1`,
              [actorId],
            ) as Promise<Array<{ density: string }>>)
          : Promise.resolve([]),
        this.listAlerts(actorId, 1, 10),
      ]);

      return {
        actorId,
        name: userRows[0]?.display_name ?? '',
        email: userRows[0]?.email ?? '',
        role: roleId || 'SUPERADMIN',
        status: userRows[0]?.status ?? 'UNKNOWN',
        density: normalizeShellDensity(prefRows[0]?.density),
        unreadAlertsCount: alertsPage.unreadCount,
        alerts: alertsPage.items,
      };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }

  async listAlerts(
    actorId: string,
    page: number,
    limit: number,
  ): Promise<{ items: NavigationShellAlertRecord[]; unreadCount: number; meta: NavigationShellPaginationMeta }> {
    const ds = assertNavShellDataSource(this.dataSource);
    const isUuid = NAV_SHELL_UUID_REGEX.test(actorId);
    const offset = (page - 1) * limit;
    try {
      const [countRows, rows] = await Promise.all([
        isUuid
          ? (ds.query(
              `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE r.alert_id IS NULL)::int AS unread_count
               FROM public.superadmin_navigation_shell_alerts a
               LEFT JOIN public.superadmin_navigation_shell_alert_reads r
                 ON r.alert_id = a.id AND r.actor_id = $1::uuid
               WHERE a.deleted_at IS NULL`,
              [actorId],
            ) as Promise<Array<{ total: number; unread_count: number }>>)
          : (ds.query(
              `SELECT COUNT(*)::int AS total, COUNT(*)::int AS unread_count
               FROM public.superadmin_navigation_shell_alerts a
               WHERE a.deleted_at IS NULL`,
            ) as Promise<Array<{ total: number; unread_count: number }>>),
        isUuid
          ? (ds.query(
              `SELECT a.id::text AS id, a.title, a.description, a.tone, a.link, a.created_at, (r.alert_id IS NULL) AS unread
               FROM public.superadmin_navigation_shell_alerts a
               LEFT JOIN public.superadmin_navigation_shell_alert_reads r
                 ON r.alert_id = a.id AND r.actor_id = $1::uuid
               WHERE a.deleted_at IS NULL
               ORDER BY a.created_at DESC, a.id DESC
               LIMIT $2 OFFSET $3`,
              [actorId, limit, offset],
            ) as Promise<AlertDbRow[]>)
          : (ds.query(
              `SELECT a.id::text AS id, a.title, a.description, a.tone, a.link, a.created_at, true AS unread
               FROM public.superadmin_navigation_shell_alerts a
               WHERE a.deleted_at IS NULL
               ORDER BY a.created_at DESC, a.id DESC
               LIMIT $1 OFFSET $2`,
              [limit, offset],
            ) as Promise<AlertDbRow[]>),
      ]);

      const total = Number(countRows[0]?.total ?? 0);
      const unreadCount = Number(countRows[0]?.unread_count ?? 0);
      return {
        items: rows.map((row) => ({
          id: row.id,
          title: row.title,
          description: row.description,
          time: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
          tone: normalizeAlertTone(row.tone),
          unread: Boolean(row.unread),
          ...(row.link ? { link: row.link } : {}),
        })),
        unreadCount,
        meta: buildAlertsPaginationMeta(total, page, limit),
      };
    } catch (error) {
      mapNavShellPgError(error);
    }
  }
}
