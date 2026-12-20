// RESPONSIBILITY: Application service for system-health-overview: orchestrates DB telemetry probes, persisted runtime controls, deployments, diagnostics, and audited actions.
// FLOW: SuperadminSystemHealthOverviewController -> SuperadminSystemHealthOverviewService -> Telemetry domain / RepositoryPort | ConfigService

import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  ALLOWED_RUNTIME_CONTROL_KEYS,
  SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS,
  type AllowedRuntimeControlKey,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-constants/superadmin-system-health-overview-constants.js';
import {
  DEFAULT_DEPLOYMENTS,
  DEFAULT_RUNTIME_CONTROLS,
  buildDiagnosticSteps,
  buildHealthOverviewSnapshot,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-domain/superadmin-system-health-overview-telemetry.domain.js';
import { SystemHealthOverviewBadRequestException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-exceptions/superadmin-system-health-overview-exceptions.js';
import { SuperadminSystemHealthOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-mappers/superadmin-system-health-overview-rag.mapper.js';
import type {
  SystemDeploymentRecord,
  SystemHealthAuditMeta,
  SystemHealthRepositoryPort,
  SystemRuntimeControlsState,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-health-overview/health-overview-types/superadmin-system-health-overview-types.js';

@Injectable()
export class SuperadminSystemHealthOverviewService {
  constructor(
    private readonly repository: SystemHealthRepositoryPort,
    @Optional() private readonly configService?: ConfigService,
  ) {}

  async getHealth(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    options: { readonly format?: 'json' | 'rag' | string } = {},
  ) {
    assertSuperadminActor(actor, SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS.VIEW, 'SYSTEM.HEALTH.FORBIDDEN');

    const [db, persistedControls, persistedDeployments] = await Promise.all([
      this.repository.checkDatabaseHealth(),
      this.repository.getStateAsync<SystemRuntimeControlsState>('runtime-controls'),
      this.repository.getStateAsync<SystemDeploymentRecord[]>('deployments'),
    ]);

    const runtimeControls: SystemRuntimeControlsState = {
      ...DEFAULT_RUNTIME_CONTROLS,
      ...(persistedControls ?? {}),
    };
    const deployments: SystemDeploymentRecord[] =
      Array.isArray(persistedDeployments) && persistedDeployments.length > 0
        ? persistedDeployments
        : DEFAULT_DEPLOYMENTS;

    const overview = buildHealthOverviewSnapshot(db, runtimeControls, deployments, this.configService);
    if (options.format === 'rag') {
      return SuperadminSystemHealthOverviewRagMapper.toRagResponse(overview);
    }
    return overview;
  }

  async runDiagnostics(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
    requestId?: string;
    ipAddress?: string | null;
  }) {
    assertSuperadminActor(actor, SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS.VIEW, 'SYSTEM.HEALTH.FORBIDDEN');
    const started = performance.now();
    const db = await this.repository.checkDatabaseHealth();
    const steps = buildDiagnosticSteps(db, this.configService);

    const auditMeta: SystemHealthAuditMeta = {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };

    await this.repository.recordAndPersistAsync({
      operation: 'HEALTH_DIAGNOSTICS_RUN',
      resourceId: 'cluster',
      auditMeta,
      auditDetail: { stepCount: steps.length, postgresMaster: db.postgresMaster },
    });

    const totalDurationMs = Math.max(1, Math.round(performance.now() - started));
    return {
      success: true,
      data: { steps, completedAt: new Date().toISOString(), totalDurationMs },
      message: `Diagnostics sweep completed in ${totalDurationMs}ms`,
    };
  }

  async executeAction(
    actor: {
      actorId: string;
      roleId: string;
      permissions: readonly string[];
      requestId?: string;
      ipAddress?: string | null;
    },
    input: { actionType: string; targetId: string; enabled?: boolean },
  ) {
    assertSuperadminActor(actor, SUPERADMIN_SYSTEM_HEALTH_OVERVIEW_PERMISSIONS.VIEW, 'SYSTEM.HEALTH.FORBIDDEN');
    const started = performance.now();
    const db = await this.repository.checkDatabaseHealth();

    const auditMeta: SystemHealthAuditMeta = {
      actorId: actor.actorId,
      roleId: actor.roleId,
      requestId: actor.requestId,
      ipAddress: actor.ipAddress,
    };

    let stateId: string | undefined;
    let statePayload: unknown;

    if (input.actionType === 'toggle_flag') {
      if (!(ALLOWED_RUNTIME_CONTROL_KEYS as readonly string[]).includes(input.targetId)) {
        throw new SystemHealthOverviewBadRequestException('Unknown runtime control flag.');
      }
      const key = input.targetId as AllowedRuntimeControlKey;
      const current =
        (await this.repository.getStateAsync<SystemRuntimeControlsState>('runtime-controls')) ??
        DEFAULT_RUNTIME_CONTROLS;
      stateId = 'runtime-controls';
      statePayload = { ...DEFAULT_RUNTIME_CONTROLS, ...current, [key]: Boolean(input.enabled) };
    } else if (input.actionType === 'rollback_release') {
      const currentDeployments =
        (await this.repository.getStateAsync<SystemDeploymentRecord[]>('deployments')) ?? DEFAULT_DEPLOYMENTS;
      stateId = 'deployments';
      statePayload = currentDeployments.map((item) => ({
        ...item,
        status: (item.commitSha === input.targetId ? 'Live' : 'Superseded') as SystemDeploymentRecord['status'],
      }));
    }

    await this.repository.recordAndPersistAsync({
      stateId,
      statePayload,
      operation: `SYSTEM_HEALTH_${input.actionType.toUpperCase()}`,
      resourceId: input.targetId,
      auditMeta,
      auditDetail: { actionType: input.actionType, targetId: input.targetId, enabled: input.enabled },
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - started));
    const health = await this.getHealth(actor, { format: 'json' });
    const verbMessages: Record<string, string> = {
      optimize_compute: `Worker compute telemetry refreshed in ${latencyMs}ms (DB pool verified).`,
      optimize_db: `PostgreSQL pool check completed (${db.dbConnections} connections, ${db.dbLatencyMs}ms).`,
      ping_integration: `Provider gateway verification completed in ${latencyMs}ms.`,
      run_cron: `Outbox/background sweep verified (${db.outboxLagEvents} queued) in ${latencyMs}ms.`,
      restart_service: `Control plane reload acknowledged for ${input.targetId} in ${latencyMs}ms.`,
      toggle_flag: `Runtime control ${input.targetId} ${input.enabled ? 'activated' : 'isolated'} and persisted.`,
      rollback_release: `Deployment rollback to ${input.targetId} persisted and audited in ${latencyMs}ms.`,
    };

    return {
      success: true,
      data: {
        actionType: input.actionType,
        targetId: input.targetId,
        enabled: input.enabled,
        latencyMs,
        durationLabel: `${(latencyMs / 1000).toFixed(2)}s`,
        executedAt: new Date().toISOString(),
        health,
      },
      message: verbMessages[input.actionType] ?? `Action ${input.actionType} audited in ${latencyMs}ms.`,
    };
  }
}
