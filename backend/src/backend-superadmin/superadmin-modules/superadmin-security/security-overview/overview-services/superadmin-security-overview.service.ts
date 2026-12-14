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

  /**
   * @description Lists active registered library tenants for tenant isolation probe selection.
   */
  async listLibraries(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listLibrariesAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Evaluates tenant isolation boundaries against registered PostgreSQL libraries.
   */
  async runIsolationProbe(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    input: { sourceLibraryId: string; targetLibraryId: string; endpoint: string },
  ) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.runIsolationProbeAsync(input);
    return { success: true, data, message: data.message };
  }

  /**
   * @description Lists active directory admin/manager accounts for audited impersonation governance.
   */
  async listAdminAccounts(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listAdminAccountsAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Authorizes a time-limited admin impersonation session and writes an immutable security audit event.
   */
  async startImpersonationSession(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    input: { targetEmail: string; durationMinutes: number; readOnly: boolean; reason: string },
  ) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.startImpersonationSessionAsync(actor.actorId, input);
    return {
      success: true,
      data,
      message: `Audited impersonation session ${data.sessionId} authorized for ${data.targetEmail}`,
    };
  }
}
