// RESPONSIBILITY: Application service for security-active-sessions: orchestrates PostgreSQL repository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityActiveSessionsCommandController | SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository

import { Injectable } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityActiveSessionsNotFoundException,
  SuperadminSecurityActiveSessionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';

import type {
  ActiveSessionAuditMeta,
  ActiveSessionPageQuery,
  ActiveSessionPaginationMeta,
  ActiveSessionRecord,
  ActiveSessionScopeCounts,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

export type { ActiveSessionRecord };

const ListActiveSessionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  scope: z.enum(['all', 'superadmin', 'library_admin']).default('all'),
  search: z.string().trim().max(128).optional(),
});

export interface ActiveSessionsRepositoryPort {
  findPageAsync(query: ActiveSessionPageQuery): Promise<{
    items: ActiveSessionRecord[];
    meta: ActiveSessionPaginationMeta;
    scopeCounts: ActiveSessionScopeCounts;
  }>;
  revokeSessionAsync(
    sessionId: string,
    auditMeta: ActiveSessionAuditMeta,
  ): Promise<ActiveSessionRecord | null>;
  revokeAllAsync(auditMeta: ActiveSessionAuditMeta): Promise<{ revokedCount: number }>;
}

export interface ActiveSessionsActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

@Injectable()
export class SuperadminSecurityActiveSessionsService {
  constructor(private readonly repo: ActiveSessionsRepositoryPort = new SuperadminSecurityActiveSessionsReadRepository()) {}

  private assertAuth(actor: ActiveSessionsActorContext, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN');
  }

  private toAuditMeta(actor: ActiveSessionsActorContext): ActiveSessionAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  async list(actor: ActiveSessionsActorContext, rawQuery: Record<string, unknown> = {}) {
    this.assertAuth(actor, 'superadmin.security.sessions.view');
    const parsed = ListActiveSessionsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        'SECURITY.ACTIVE_SESSIONS.INVALID_QUERY',
        'Invalid active sessions query parameters.',
      );
    }
    const result = await this.repo.findPageAsync(parsed.data);
    return {
      total: result.meta.total,
      items: result.items,
      meta: result.meta,
      scopeCounts: result.scopeCounts,
    };
  }

  async revoke(actor: ActiveSessionsActorContext, sessionId: string) {
    this.assertAuth(actor, 'superadmin.security.sessions.revoke');
    const normalizedId = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (!normalizedId || normalizedId.length > 128) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        'SECURITY.ACTIVE_SESSIONS.INVALID_SESSION_ID',
        'sessionId must be a non-empty string up to 128 characters.',
      );
    }
    const revoked = await this.repo.revokeSessionAsync(normalizedId, this.toAuditMeta(actor));
    if (!revoked) {
      throw new SuperadminSecurityActiveSessionsNotFoundException(
        'SECURITY.ACTIVE_SESSIONS.NOT_FOUND',
        `Active session ${normalizedId} was not found.`,
      );
    }
    return revoked;
  }

  async revokeAll(actor: ActiveSessionsActorContext) {
    this.assertAuth(actor, 'superadmin.security.sessions.revoke');
    return this.repo.revokeAllAsync(this.toAuditMeta(actor));
  }
}
