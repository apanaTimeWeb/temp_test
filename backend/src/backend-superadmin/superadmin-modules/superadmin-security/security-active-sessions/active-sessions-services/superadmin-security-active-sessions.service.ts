// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

export interface ActiveSessionRecord {
  readonly sessionId: string;
  readonly actorId: string;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly status: 'ACTIVE' | 'REVOKED';
  readonly createdAt: string;
}

/**
 * superadmin-security-active-sessions.service implementation.
 */
@Injectable()
export class SuperadminSecurityActiveSessionsService {
  private readonly sessions = new Map<string, ActiveSessionRecord>();

  seed(items: readonly ActiveSessionRecord[]): void {
    this.sessions.clear();
    for (const s of items) this.sessions.set(s.sessionId, s);
  }

  private assertAuth(actor: { actorId: string; roleId: string; permissions: readonly string[] }, perm: string) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes(perm)) {
      throw new ForbiddenException('SECURITY.ACTIVE_SESSIONS.FORBIDDEN');
    }
  }

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    this.assertAuth(actor, 'superadmin.security.sessions.view');
    const items = Array.from(this.sessions.values());
    return { total: items.length, items };
  }

  revoke(actor: { actorId: string; roleId: string; permissions: readonly string[] }, sessionId: string) {
    this.assertAuth(actor, 'superadmin.security.sessions.revoke');
    const existing = this.sessions.get(sessionId);
    if (!existing) throw new NotFoundException(`SECURITY.ACTIVE_SESSIONS.NOT_FOUND:${sessionId}`);
    const revoked: ActiveSessionRecord = { ...existing, status: 'REVOKED' };
    this.sessions.set(sessionId, revoked);
    return revoked;
  }
}
