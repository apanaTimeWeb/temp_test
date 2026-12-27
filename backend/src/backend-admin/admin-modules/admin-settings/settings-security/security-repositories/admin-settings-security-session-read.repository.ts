// RESPONSIBILITY: Read repository for tenant-scoped sessions, failed logins, and managed users (Rule 7, 39A, 75).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecuritySessionReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { AdminSettingsSecurityEventMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-event.mapper.js';
import { AdminSettingsSecurityMapper } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminSettingsSecurityFailedLoginDomain,
  AdminSettingsSecurityManagedUserDomain,
  AdminSettingsSecuritySessionDomain,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-domain/admin-settings-security.domain.js';
import type {
  AdminSecurityFailedLoginDbRow,
  AdminSecurityManagedUserDbRow,
  AdminSecuritySessionDbRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-security/security-types/admin-settings-security.types.js';

@Injectable()
export class AdminSettingsSecuritySessionReadRepository {
  constructor(
    private readonly mapper: AdminSettingsSecurityMapper,
    private readonly eventMapper: AdminSettingsSecurityEventMapper,
  ) {}

  /** [Scope: MASTER_DB] Lists active user sessions associated with the tenant library. */
  async listActiveSessions(
    manager: EntityManager,
    libraryId: string,
    currentSessionId?: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecuritySessionDomain[]; total: number }> {
    const scopeWhere = `s.deleted_at IS NULL
      AND s.revoked_at IS NULL
      AND LOWER(s.status) = 'active'
      AND (s.expires_at IS NULL OR s.expires_at > NOW())
      AND EXISTS (
        SELECT 1 FROM public.role_user_assignments rua
        WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
          AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT s.id::text AS id, u.id::text AS user_id, u.display_name AS user_name, u.email AS user_email,
              COALESCE(
                (SELECT r.name
                 FROM public.role_user_assignments rua2
                 INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                 WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                 ORDER BY rua2.created_at DESC, rua2.id DESC
                 LIMIT 1),
                'Staff'
              ) AS user_role,
              s.device, s.browser, s.location, s.ip_address::text AS ip_address, s.last_seen_at, s.started_at
       FROM public.user_sessions s
       INNER JOIN public.users u ON u.id = s.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}
       ORDER BY s.last_seen_at DESC, s.id DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecuritySessionDbRow[];

    return { items: rows.map((r) => this.eventMapper.toSessionDomain(r, currentSessionId)), total };
  }

  /** [Scope: MASTER_DB] Lists recent failed login attempts for this tenant (including tagged unknown-email attempts, zero cross-tenant leak). */
  async listFailedLogins(
    manager: EntityManager,
    libraryId: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityFailedLoginDomain[]; total: number }> {
    const scopeWhere = `LOWER(la.status) <> 'success'
      AND (
        la.library_id = $1::uuid
        OR (
          la.user_id IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM public.role_user_assignments rua
            WHERE rua.user_id = la.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
              AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
          )
        )
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.user_login_attempts la
       LEFT JOIN public.users u ON u.id = la.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT la.id::text AS id, la.user_id::text AS user_id,
              COALESCE(NULLIF(u.email, ''), u.display_name, la.attempted_email_masked, 'Unknown account') AS account,
              la.ip_address::text AS ip_address, la.device, la.browser, la.location, la.failure_reason, la.occurred_at
       FROM public.user_login_attempts la
       LEFT JOIN public.users u ON u.id = la.user_id AND u.deleted_at IS NULL
       WHERE ${scopeWhere}
       ORDER BY la.occurred_at DESC, la.id DESC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityFailedLoginDbRow[];

    return { items: rows.map((r) => this.eventMapper.toFailedLoginDomain(r)), total };
  }

  /** [Scope: MASTER_DB] Lists managed user accounts scoped to the tenant library for lock/unlock controls. */
  async listManagedUsers(
    manager: EntityManager,
    libraryId: string,
    limit = 50,
    offset = 0,
  ): Promise<{ items: AdminSettingsSecurityManagedUserDomain[]; total: number }> {
    const scopeWhere = `u.deleted_at IS NULL
      AND EXISTS (
        SELECT 1 FROM public.role_user_assignments rua
        WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
          AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
      )`;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.users u WHERE ${scopeWhere}`,
      [libraryId],
    )) as Array<{ total: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT u.id::text AS id, u.display_name, u.email, u.status, u.locked_at, u.lock_reason,
              COALESCE(
                (SELECT r.name
                 FROM public.role_user_assignments rua2
                 INNER JOIN public.roles r ON r.id = rua2.role_id AND r.deleted_at IS NULL
                 WHERE rua2.user_id = u.id AND rua2.library_id = $1::uuid AND rua2.deleted_at IS NULL
                 ORDER BY rua2.created_at DESC, rua2.id DESC
                 LIMIT 1),
                'Staff'
              ) AS user_role
       FROM public.users u
       WHERE ${scopeWhere}
       ORDER BY CASE WHEN UPPER(u.status) = 'LOCKED' OR u.locked_at IS NOT NULL THEN 0 ELSE 1 END,
                u.display_name ASC, u.id ASC
       LIMIT $2 OFFSET $3`,
      [libraryId, limit, offset],
    )) as AdminSecurityManagedUserDbRow[];

    return { items: rows.map((r) => this.mapper.toManagedUserDomain(r)), total };
  }
}
