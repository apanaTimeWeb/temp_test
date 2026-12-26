// RESPONSIBILITY: Write repository for tenant-scoped session revocation with targeted cache invalidation (Rule 7, 75, 99).
// FLOW: AdminSettingsSecurityService -> AdminSettingsSecuritySessionWriteRepository -> PostgreSQL

import { Inject, Injectable, Optional } from '@nestjs/common';

import { CoreAuthorizationContextService } from '@/core/authorization/services/core-authorization-context.service.js';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import type { EntityManager } from 'typeorm';

@Injectable()
export class AdminSettingsSecuritySessionWriteRepository {
  constructor(
    @Optional() @Inject(CoreAuthorizationContextService) private readonly authContext?: CoreAuthorizationContextService,
  ) {}

  /** [Scope: MASTER_DB] Revokes a single active session strictly scoped to non-foreign, lower-privilege tenant users. */
  async revokeSession(
    manager: EntityManager,
    libraryId: string,
    sessionId: string,
    actorRole = 'ADMIN',
  ): Promise<{ id: string; userId: string } | null> {
    const canTouchAdmin = actorRole.trim().toUpperCase() === 'LIBRARY_OWNER' || actorRole.trim().toUpperCase() === 'SUPERADMIN';
    const protectedRoles = canTouchAdmin
      ? `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner')`
      : `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner', 'admin')`;
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions s
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = s.revision + 1
       WHERE s.id = $2::uuid
         AND s.deleted_at IS NULL
         AND s.revoked_at IS NULL
         AND (s.expires_at IS NULL OR s.expires_at > NOW())
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = s.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
             AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
         )
         AND NOT EXISTS (
           SELECT 1 FROM public.role_user_assignments rua_fx
           INNER JOIN public.roles r_fx ON r_fx.id = rua_fx.role_id AND r_fx.deleted_at IS NULL
           WHERE rua_fx.user_id = s.user_id AND rua_fx.deleted_at IS NULL
             AND (rua_fx.expires_at IS NULL OR rua_fx.expires_at > NOW())
             AND (rua_fx.library_id IS DISTINCT FROM $1::uuid OR LOWER(r_fx.name) IN ${protectedRoles})
         )
       RETURNING s.id::text AS id, s.user_id::text AS user_id`,
      [libraryId, sessionId],
    )) as Array<{ id: string; user_id: string }>;
    if (!rows[0]) return null;

    return { id: rows[0].id, userId: rows[0].user_id };
  }

  /** Post-commit cache invalidation for a single revoked session. */
  async invalidateSessionCache(userId: string, sessionId: string): Promise<void> {
    await this.authContext?.invalidateSession(userId, sessionId);
  }

  /** Post-commit cache invalidation for multiple revoked sessions. */
  async invalidateSessionsCache(sessions: ReadonlyArray<{ id: string; userId: string }>): Promise<void> {
    for (const s of sessions) {
      await this.authContext?.invalidateSession(s.userId, s.id);
    }
  }

  /** [Scope: MASTER_DB] Revokes active sessions for tenant-only non-protected users (except optional current session). */
  async revokeOtherSessions(
    manager: EntityManager,
    libraryId: string,
    exceptSessionId?: string,
    actorRole = 'ADMIN',
  ): Promise<{ revokedCount: number; sessions: Array<{ id: string; userId: string }> }> {
    const canTouchAdmin = actorRole.trim().toUpperCase() === 'LIBRARY_OWNER' || actorRole.trim().toUpperCase() === 'SUPERADMIN';
    const protectedRoles = canTouchAdmin
      ? `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner')`
      : `('superadmin', 'platform_admin', 'platform_superadmin', 'library_owner', 'admin')`;
    const params: unknown[] = [libraryId];
    let exceptSql = '';
    if (exceptSessionId) {
      params.push(exceptSessionId);
      exceptSql = ` AND s.id <> $${params.length}::uuid`;
    }
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions s
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = s.revision + 1
       WHERE s.deleted_at IS NULL
         AND s.revoked_at IS NULL
         AND LOWER(s.status) = 'active'
         AND (s.expires_at IS NULL OR s.expires_at > NOW())
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = s.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
             AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
         )
         AND NOT EXISTS (
           SELECT 1 FROM public.role_user_assignments rua_fx
           INNER JOIN public.roles r_fx ON r_fx.id = rua_fx.role_id AND r_fx.deleted_at IS NULL
           WHERE rua_fx.user_id = s.user_id AND rua_fx.deleted_at IS NULL
             AND (rua_fx.expires_at IS NULL OR rua_fx.expires_at > NOW())
             AND (rua_fx.library_id IS DISTINCT FROM $1::uuid OR LOWER(r_fx.name) IN ${protectedRoles})
         )${exceptSql}
       RETURNING s.id::text AS id, s.user_id::text AS user_id`,
      params,
    )) as Array<{ id: string; user_id: string }>;

    return {
      revokedCount: rows.length,
      sessions: rows.map((row) => ({ id: row.id, userId: row.user_id })),
    };
  }
}
