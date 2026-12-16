// RESPONSIBILITY: Application service for security-overview: orchestrates SuperadminSecurityOverviewReadRepository; owns no SQL (Rule 7).
// FLOW: SuperadminSecurityOverviewQueryController -> SuperadminSecurityOverviewService -> SuperadminSecurityOverviewReadRepository

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminSecurityOverviewReadRepository,
  type SecurityOverviewAuditMeta,
  type SecurityOverviewPosture,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-repositories/superadmin-security-overview-read.repository.js';

export type { SecurityOverviewAuditMeta, SecurityOverviewPosture };

export interface SecurityOverviewActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId?: string;
  readonly ipAddress?: string;
}

export interface SecurityOverviewRepositoryPort {
  getPostureAsync(): Promise<SecurityOverviewPosture>;
  listLibrariesAsync(): Promise<
    ReadonlyArray<{ id: string; code: string; name: string; status: string }>
  >;
  runIsolationProbeAsync(
    input: { sourceLibraryId: string; targetLibraryId: string; endpoint: string },
    auditMeta?: SecurityOverviewAuditMeta,
  ): Promise<{
    status: number;
    code: string;
    message: string;
    blocked: boolean;
    timestamp: string;
  }>;
  listAdminAccountsAsync(): Promise<
    ReadonlyArray<{ id: string; email: string; name: string; role: string; branch: string }>
  >;
  startImpersonationSessionAsync(
    auditMeta: SecurityOverviewAuditMeta,
    input: { targetEmail: string; durationMinutes: number; readOnly: boolean; reason: string },
  ): Promise<{
    sessionId: string;
    targetEmail: string;
    durationMinutes: number;
    readOnly: boolean;
    expiresAt: string;
    loggedAt: string;
  }>;
}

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
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    return this.repo.getPostureAsync();
  }

  /**
   * @description Lists active registered library tenants for tenant isolation probe selection.
   */
  async listLibraries(actor: SecurityOverviewActorContext) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listLibrariesAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Evaluates tenant isolation boundaries against registered PostgreSQL libraries.
   */
  async runIsolationProbe(
    actor: SecurityOverviewActorContext,
    input: { sourceLibraryId: string; targetLibraryId: string; endpoint: string },
  ) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.runIsolationProbeAsync(input, this.toAuditMeta(actor));
    return { success: true, data, message: data.message };
  }

  /**
   * @description Lists active directory admin/manager accounts for audited impersonation governance.
   */
  async listAdminAccounts(actor: SecurityOverviewActorContext) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.listAdminAccountsAsync();
    return { success: true, data, message: 'OK' };
  }

  /**
   * @description Authorizes a time-limited admin impersonation session and writes an immutable security audit event.
   */
  async startImpersonationSession(
    actor: SecurityOverviewActorContext,
    input: { targetEmail: string; durationMinutes: number; readOnly: boolean; reason: string },
  ) {
    assertSuperadminActor(actor, 'superadmin.security.overview.view', 'SECURITY.OVERVIEW.FORBIDDEN');
    const data = await this.repo.startImpersonationSessionAsync(this.toAuditMeta(actor), input);
    return {
      success: true,
      data,
      message: `Audited impersonation session ${data.sessionId} authorized for ${data.targetEmail}`,
    };
  }
}
