// RESPONSIBILITY: Application service for security-overview: orchestrates SuperadminSecurityOverviewReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityOverviewReadRepository,
  type SecurityOverviewPosture,
  type SecurityOverviewSeedData,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.js';

export type { SecurityOverviewPosture, SecurityOverviewSeedData };

/**
 * superadmin-security-overview.service implementation.
 */
@Injectable()
export class SuperadminSecurityOverviewService {
  private readonly repo: SuperadminSecurityOverviewReadRepository;

  constructor(@Optional() repository?: SuperadminSecurityOverviewReadRepository) {
    this.repo = repository ?? new SuperadminSecurityOverviewReadRepository();
  }

  /**
   * @description Seeds security overview counters strictly for offline unit test harnesses.
   */
  seed(data: SecurityOverviewSeedData): void {
    this.repo.seed(data);
  }

  /**
   * @description Computes real security overview posture from authoritative security tables.
   */
  async getPosture(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<SecurityOverviewPosture> {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    return this.repo.getPostureAsync();
  }
}
