// FLOW: Controller -> Service -> Repository
import { ForbiddenException, Injectable } from '@nestjs/common';

export interface SecurityOverviewPosture {
  readonly securityScore: number;
  readonly activeSessionsCount: number;
  readonly blockedIpsCount: number;
  readonly activeThreatsCount: number;
  readonly mfaEnforcedRoles: readonly string[];
  readonly generatedAt: string;
}

/**
 * superadmin-security-overview.service implementation.
 */
@Injectable()
export class SuperadminSecurityOverviewService {
  getPosture(actor: { actorId: string; roleId: string; permissions: readonly string[] }): SecurityOverviewPosture {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.security.overview.view')) {
      throw new ForbiddenException('SECURITY.OVERVIEW.FORBIDDEN');
    }
    return {
      securityScore: 94,
      activeSessionsCount: 18,
      blockedIpsCount: 4,
      activeThreatsCount: 1,
      mfaEnforcedRoles: ['SUPERADMIN', 'ADMIN'],
      generatedAt: new Date().toISOString(),
    };
  }
}
