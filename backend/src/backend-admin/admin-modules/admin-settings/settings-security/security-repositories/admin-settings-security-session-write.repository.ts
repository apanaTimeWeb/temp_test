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

  /** [Scope: MASTER_DB] Revokes a single active session belonging to the tenant library and invalidates only that session cache. */
  async revokeSession(manager: EntityManager, libraryId: string, sessionId: string): Promise<{ id: string; userId: string } | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.user_sessions s
       SET status = 'REVOKED',
           revoked_at = NOW(),
           updated_at = NOW(),
           revision = s.revision + 1
       WHERE s.id = $2::uuid
         AND s.deleted_at IS NULL
         AND s.revoked_at IS NULL
         AND EXISTS (
           SELECT 1 FROM public.role_user_assignments rua
           WHERE rua.user_id = s.user_id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL
         )
       RETURNING s.id::text AS id, s.user_id::text AS user_id`,
      [libraryId, sessionId],
    )) as Array<{ id: string; user_id: string }>;
    if (!rows[0]) return null;

    await this.authContext?.invalidateSession(rows[0].user_id, rows[0].id);
    return { id: rows[0].id, userId: rows[0].user_id };
  }

  /** [Scope: MASTER_DB] Revokes active sessions for the tenant library (except optional current session) without global cache wipe. */
  async revokeOtherSessions(
    manager: EntityManager,
    libraryId: string,
    exceptSessionId?: string,
  ): Promise<{ revokedCount: number }> {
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
         )${exceptSql}
       RETURNING s.id::text AS id, s.user_id::text AS user_id`,
      params,
    )) as Array<{ id: string; user_id: string }>;

    for (const row of rows) {
      await this.authContext?.invalidateSession(row.user_id, row.id);
    }

    return { revokedCount: rows.length };
  }
}
