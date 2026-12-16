// RESPONSIBILITY: Application service for data-resilience-posture: enforces RBAC and orchestrates SuperadminDataResilienceRepository.
// FLOW: Controllers -> SuperadminDataResilienceService -> SuperadminDataResilienceRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminDataResilienceInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  type DataResiliencePostureRecord,
  type QuickBackupCommandRecord,
  type RestoreDrillCommandRecord,
  SuperadminDataResilienceRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';

export const QuickBackupRequestSchema = z
  .object({
    snapshotName: z.string().trim().min(3).max(100).optional(),
    backupType: z.enum(['FULL_PLATFORM', 'TENANT_DATABASE_ONLY', 'BLOB_STORAGE_ONLY']).optional().default('FULL_PLATFORM'),
    encryptionMode: z.literal('AES_256_GCM').optional().default('AES_256_GCM'),
    dualRegionSync: z.boolean().optional().default(true),
    reason: z.string().trim().min(5).max(500).optional(),
  })
  .strict();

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
   * Queues a quick backup snapshot in PostgreSQL with fail-closed QUEUED status and full operator metadata.
   */
  async triggerQuickBackup(actor: SuperadminDataResilienceActor, rawBody?: unknown): Promise<QuickBackupCommandRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    const normalizedInput = rawBody && typeof rawBody === 'object' ? rawBody : {};
    const parsed = QuickBackupRequestSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.message);
    }

    const id = randomUUID();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const snapshotName = parsed.data.snapshotName ?? `platform-snap-${dateStamp}-${id.slice(0, 6)}`;

    const entry: QuickBackupCommandRecord = {
      id,
      snapshotId: id,
      snapshotName,
      scope: parsed.data.backupType === 'FULL_PLATFORM' ? 'PLATFORM_FULL' : parsed.data.backupType,
      backupType: parsed.data.backupType,
      encryptionMode: parsed.data.encryptionMode,
      dualRegionSync: parsed.data.dualRegionSync,
      reason: parsed.data.reason ?? 'On-demand disaster recovery snapshot',
      status: 'QUEUED',
      actorId: actor.actorId,
      actorRole: actor.roleId,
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
      actorRole: actor.roleId,
    });
  }
}
