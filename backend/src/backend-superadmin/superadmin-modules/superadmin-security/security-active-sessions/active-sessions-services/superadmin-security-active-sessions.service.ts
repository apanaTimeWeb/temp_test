// RESPONSIBILITY: Application service for security-active-sessions: orchestrates SuperadminSecurityActiveSessionsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityActiveSessionsCommandController | SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityActiveSessionsNotFoundException,
  SuperadminSecurityActiveSessionsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-exceptions/superadmin-security-active-sessions-exceptions.js';
import { SuperadminSecurityActiveSessionsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-repositories/superadmin-security-active-sessions-read.repository.js';

import type { ActiveSessionRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-types/superadmin-security-active-sessions-record.types.js';

export type { ActiveSessionRecord };

/**
 * superadmin-security-active-sessions.service implementation.
 */
@Injectable()
export class SuperadminSecurityActiveSessionsService {
  private readonly repo: SuperadminSecurityActiveSessionsReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityActiveSessionsReadRepository) {
    this.repo = repository ?? new SuperadminSecurityActiveSessionsReadRepository();
  }

  /**
   * @description Seeds active session records strictly for offline unit test harnesses.
   */
  seed(items: readonly ActiveSessionRecord[]): void {
    this.repo.seed(items);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN');
  }

  /**
   * @description Lists active sessions.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.sessions.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Revokes an active session by ID.
   */
  async revoke(actor: { actorId: string; roleId: string; permissions: readonly string[] }, sessionId: string) {
    this.assertAuth(actor, 'superadmin.security.sessions.revoke');
    const normalizedId = typeof sessionId === 'string' ? sessionId.trim() : '';
    if (!normalizedId || normalizedId.length > 128) {
      throw new SuperadminSecurityActiveSessionsValidationException(
        'SECURITY.ACTIVE_SESSIONS.INVALID_SESSION_ID',
        'sessionId must be a non-empty string up to 128 characters.',
      );
    }
    const existing = await this.repo.findByIdAsync(normalizedId);
    if (!existing) {
      throw new SuperadminSecurityActiveSessionsNotFoundException(
        'SECURITY.ACTIVE_SESSIONS.NOT_FOUND',
        `Active session ${normalizedId} was not found.`,
      );
    }
    const revoked: ActiveSessionRecord = { ...existing, status: 'REVOKED' };
    return this.repo.saveAsync(revoked);
  }
}
