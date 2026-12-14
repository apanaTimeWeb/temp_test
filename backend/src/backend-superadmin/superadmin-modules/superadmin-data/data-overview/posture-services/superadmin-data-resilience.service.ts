// RESPONSIBILITY: Application service for data-resilience-posture: enforces RBAC and orchestrates SuperadminDataResilienceRepository.
// FLOW: Controllers -> SuperadminDataResilienceService -> SuperadminDataResilienceRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminDataResilienceInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  type DataResiliencePostureRecord,
  type QuickBackupCommandRecord,
  type RestoreDrillCommandRecord,
  SuperadminDataResilienceRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';

export interface SuperadminDataResilienceActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for superadmin data resilience posture queries and quick-backup triggers.
 */
@Injectable()
export class SuperadminDataResilienceService {
  constructor(@Optional() private readonly repo?: SuperadminDataResilienceRepository) {}

  private assertRepository(): SuperadminDataResilienceRepository {
    if (!this.repo) {
      throw new SuperadminDataResilienceInternalException('Data resilience repository is not available');
    }
    return this.repo;
  }

  /**
   * Returns current data resilience posture metrics from PostgreSQL.
   */
  async getPosture(actor: SuperadminDataResilienceActor): Promise<DataResiliencePostureRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getPostureAsync();
  }

  /**
   * Returns Data Overview DR metrics for the frontend cockpit.
   */
  async getOverviewMetrics(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getOverviewMetricsAsync();
  }

  /**
   * Returns RPO/RTO compliance metrics for the frontend cockpit.
   */
  async getRpoRtoStatus(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getRpoRtoStatusAsync();
  }

  /**
   * Returns recent data operations activity items.
   */
  async getRecentActivity(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getRecentActivityAsync();
  }

  /**
   * Returns PostgreSQL storage breakdown categories.
   */
  async getStorageBreakdown(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getStorageBreakdownAsync();
  }

  /**
   * Queues a full-platform quick backup in PostgreSQL with fail-closed QUEUED status.
   */
  async triggerQuickBackup(actor: SuperadminDataResilienceActor): Promise<QuickBackupCommandRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    const entry: QuickBackupCommandRecord = {
      id: randomUUID(),
      scope: 'PLATFORM_FULL',
      status: 'QUEUED',
      actorId: actor.actorId,
      createdAt: new Date().toISOString(),
    };
    return this.assertRepository().queueQuickBackupAsync(entry);
  }

  /**
   * Executes a PostgreSQL integrity & sandbox restore verification drill and persists the audit record.
   */
  async runRestoreDrill(actor: SuperadminDataResilienceActor): Promise<RestoreDrillCommandRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().runRestoreDrillAsync({
      drillId: randomUUID(),
      actorId: actor.actorId,
    });
  }
}
