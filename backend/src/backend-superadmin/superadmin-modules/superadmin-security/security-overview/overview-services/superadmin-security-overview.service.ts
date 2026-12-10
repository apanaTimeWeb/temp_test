// RESPONSIBILITY: Application service for security-overview (security overview): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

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
  /**
   * @description Executes getPosture operation.
   * @returns Operation result.
   */
  getPosture(actor: { actorId: string; roleId: string; permissions: readonly string[] }): SecurityOverviewPosture {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    return {
      securityScore: 94,
      activeSessionsCount: 18,
      blockedIpsCount: 4,
      activeThreatsCount: 1,
      mfaEnforcedRoles: [UserRole.SUPERADMIN, UserRole.ADMIN],
      generatedAt: new Date().toISOString(),
    };
  }
}
