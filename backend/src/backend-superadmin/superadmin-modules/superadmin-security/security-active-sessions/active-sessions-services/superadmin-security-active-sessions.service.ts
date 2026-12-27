// RESPONSIBILITY: Application service for security-active-sessions: orchestrates PostgreSQL repository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityActiveSessionsCommandController | SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-constants/superadmin-security-active-sessions-constants.js';
import { ListActiveSessionsQuerySchema } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-dto/superadmin-security-active-sessions-query.dto.js';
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

export interface ActiveSessionsListResult {
  readonly total: number;
  readonly items: ActiveSessionRecord[];
  readonly meta: ActiveSessionPaginationMeta;
  readonly scopeCounts: ActiveSessionScopeCounts;
}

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
  readonly sessionId?: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

const { ERROR_CODES, PERMISSIONS, MAX_SESSION_ID_LENGTH } = SUPERADMIN_SECURITY_ACTIVE_SESSIONS_CONSTANTS;

@Injectable()
export class SuperadminSecurityActiveSessionsService {
  constructor(private readonly repo: ActiveSessionsRepositoryPort = new SuperadminSecurityActiveSessionsReadRepository()) {}

  private assertAuth(actor: ActiveSessionsActorContext, perm: string): void {
    assertSuperadminActor(actor, perm, ERROR_CODES.FORBIDDEN);
  }

  private toAuditMeta(actor: ActiveSessionsActorContext): ActiveSessionAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
      ...(actor.sessionId ? { currentSessionId: actor.sessionId } : {}),
    };
  }

  /**
   * Lists paginated active sessions and scope breakdown after RBAC and query validation.
   */
  async list(
    actor: ActiveSessionsActorContext,
    rawQuery: Record<string, unknown> = {},
  ): Promise<ActiveSessionsListResult> {
    this.assertAuth(actor, PERMISSIONS.VIEW);
    const parsed = ListActiveSessionsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        ERROR_CODES.INVALID_QUERY,
        'Invalid active sessions query parameters.',
        'errors.invalidQuery',
      );
    }
    const { format: _format, ...repoQuery } = parsed.data;
    if (repoQuery.dateFrom && repoQuery.dateTo && repoQuery.dateFrom > repoQuery.dateTo) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        ERROR_CODES.INVALID_QUERY,
        'dateFrom must be on or before dateTo.',
        'errors.invalidQuery',
      );
    }
    const result = await this.repo.findPageAsync(repoQuery);
    return {
      total: result.meta.total,
      items: result.items,
      meta: result.meta,
      scopeCounts: result.scopeCounts,
    };
  }

  /**
   * Revokes a single active session by ID and writes audit/outbox evidence.
   */
  async revoke(actor: ActiveSessionsActorContext, sessionId: string): Promise<ActiveSessionRecord> {
    this.assertAuth(actor, PERMISSIONS.REVOKE);
    const normalizedId = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (!normalizedId || normalizedId.length > MAX_SESSION_ID_LENGTH) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        ERROR_CODES.INVALID_SESSION_ID,
        `sessionId must be a non-empty string up to ${MAX_SESSION_ID_LENGTH} characters.`,
        'errors.invalidSessionId',
      );
    }
    const revoked = await this.repo.revokeSessionAsync(normalizedId, this.toAuditMeta(actor));
    if (!revoked) {
      throw new SuperadminSecurityActiveSessionsNotFoundException(
        ERROR_CODES.NOT_FOUND,
        `Active session ${normalizedId} was not found.`,
        'errors.notFound',
      );
    }
    return revoked;
  }

  /**
   * Revokes all active non-deleted sessions and writes audit/outbox evidence.
   */
  async revokeAll(actor: ActiveSessionsActorContext): Promise<{ revokedCount: number }> {
    this.assertAuth(actor, PERMISSIONS.REVOKE);
    return this.repo.revokeAllAsync(this.toAuditMeta(actor));
  }
}
