// RESPONSIBILITY: Application service for security-overview: orchestrates SuperadminSecurityOverviewReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-constants/superadmin-security-overview-constants.js';
import { SuperadminSecurityOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.js';
import type {
  SecurityOverviewActorContext,
  SecurityOverviewAdminAccount,
  SecurityOverviewAuditMeta,
  SecurityOverviewEnvelope,
  SecurityOverviewImpersonationInput,
  SecurityOverviewImpersonationResult,
  SecurityOverviewIsolationProbeInput,
  SecurityOverviewIsolationProbeResult,
  SecurityOverviewLibraryOption,
  SecurityOverviewPosture,
  SecurityOverviewRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-types/superadmin-security-overview-types.js';

export type {
  SecurityOverviewActorContext,
  SecurityOverviewAuditMeta,
  SecurityOverviewPosture,
  SecurityOverviewRepositoryPort,
};

const { PERMISSIONS } = SUPERADMIN_SECURITY_OVERVIEW_CONSTANTS;

@Injectable()
export class SuperadminSecurityOverviewService {
  constructor(
    @Optional()
    private readonly repo: SecurityOverviewRepositoryPort = new SuperadminSecurityOverviewReadRepository(),
  ) {}

  private toAuditMeta(actor: SecurityOverviewActorContext): SecurityOverviewAuditMeta {
    return {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId ?? '',
      ipAddress: actor.ipAddress ?? '',
    };
  }

  /**
   * @description Computes real security overview posture from authoritative security tables.
   */
  async getPosture(actor: SecurityOverviewActorContext): Promise<SecurityOverviewPosture> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.OVERVIEW.FORBIDDEN');
    return this.repo.getPostureAsync();
  }

  /**
   * @description Lists active registered library tenants for tenant isolation probe selection.
   */
  async listLibraries(
    actor: SecurityOverviewActorContext,
  ): Promise<SecurityOverviewEnvelope<ReadonlyArray<SecurityOverviewLibraryOption>>> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listLibrariesAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Evaluates tenant isolation boundaries against registered PostgreSQL libraries.
   */
  async runIsolationProbe(
    actor: SecurityOverviewActorContext,
    input: SecurityOverviewIsolationProbeInput,
  ): Promise<SecurityOverviewEnvelope<SecurityOverviewIsolationProbeResult>> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.runIsolationProbeAsync(input, this.toAuditMeta(actor));
    return { success: true, data, message: data.message };
  }

  /**
   * @description Lists active directory admin/manager accounts for audited impersonation governance.
   */
  async listAdminAccounts(
    actor: SecurityOverviewActorContext,
  ): Promise<SecurityOverviewEnvelope<ReadonlyArray<SecurityOverviewAdminAccount>>> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listAdminAccountsAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Authorizes a time-limited admin impersonation session and writes an immutable security audit event.
   */
  async startImpersonationSession(
    actor: SecurityOverviewActorContext,
    input: SecurityOverviewImpersonationInput,
  ): Promise<SecurityOverviewEnvelope<SecurityOverviewImpersonationResult>> {
    assertSuperadminActor(actor, PERMISSIONS.VIEW, 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.startImpersonationSessionAsync(this.toAuditMeta(actor), input);
    return {
      success: true,
      data,
      message: `Audited impersonation session ${data.sessionId} authorized for ${data.targetEmail}`,
    };
  }
}
