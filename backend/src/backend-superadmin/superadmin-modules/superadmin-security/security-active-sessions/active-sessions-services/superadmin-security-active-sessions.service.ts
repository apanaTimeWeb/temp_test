// RESPONSIBILITY: Application service for security-active-sessions (security active sessions): orchestrates SuperadminSecurityActiveSessionsReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityActiveSessionsCommandController | SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> SuperadminSecurityActiveSessionsReadRepository

import { Injectable, NotFoundException, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly ActiveSessionRecord[]): void {
    this.repo.seed(items);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    assertSuperadminActor(actor, perm, 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN');
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.sessions.view');
    const items = await this.repo.findAllAsync();
    return { total: items.length, items };
  }

  /**
   * @description Executes revoke operation.
   * @returns Promise resolving to the operation result.
   */
  async revoke(actor: { actorId: string; roleId: string; permissions: readonly string[] }, sessionId: string) {
    this.assertAuth(actor, 'superadmin.security.sessions.revoke');
    const existing = await this.repo.findByIdAsync(sessionId);
    if (!existing) throw new NotFoundException(`SECURITY.ACTIVE_SESSIONS.NOT_FOUND:${sessionId}`);
    const revoked: ActiveSessionRecord = { ...existing, status: 'REVOKED' };
    return this.repo.saveAsync(revoked);
  }
}
