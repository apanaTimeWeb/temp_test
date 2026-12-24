// RESPONSIBILITY: Application service for data-overview (data-resilience-posture): enforces RBAC, validates DTOs, and orchestrates repository.
// FLOW: Controllers -> SuperadminDataResilienceService -> SuperadminDataResilienceRepository

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  DataResilienceFormatSchema,
  QuickBackupRequestSchema,
  type SuperadminDataResilienceActor,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-dto/superadmin-data-resilience.dto.js';
import {
  SuperadminDataResilienceInternalException,
  SuperadminDataResilienceValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-exceptions/superadmin-data-resilience-posture-exceptions.js';
import {
  type DataResiliencePostureRecord,
  type QuickBackupCommandRecord,
  type RestoreDrillCommandRecord,
  SuperadminDataResilienceRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience.repository.js';
import { formatResilienceZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-overview/posture-repositories/superadmin-data-resilience-helpers.js';

export { DataResilienceFormatSchema, QuickBackupRequestSchema, type SuperadminDataResilienceActor };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable()
export class SuperadminDataResilienceService {
  constructor(@Optional() private readonly repo?: SuperadminDataResilienceRepository) {}

  private assertRepository(): SuperadminDataResilienceRepository {
    if (!this.repo) {
      throw new SuperadminDataResilienceInternalException('Data resilience repository is not available', 'DATA_RESILIENCE.REPOSITORY_UNAVAILABLE');
    }
    return this.repo;
  }

  async getPosture(actor: SuperadminDataResilienceActor): Promise<DataResiliencePostureRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getPostureAsync();
  }

  async getOverviewMetrics(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getOverviewMetricsAsync();
  }

  async getRpoRtoStatus(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getRpoRtoStatusAsync();
  }

  async getRecentActivity(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getRecentActivityAsync();
  }

  async getStorageBreakdown(actor: SuperadminDataResilienceActor) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.view', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().getStorageBreakdownAsync();
  }

  async triggerQuickBackup(actor: SuperadminDataResilienceActor, rawBody?: unknown): Promise<QuickBackupCommandRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    const parsed = QuickBackupRequestSchema.safeParse(rawBody && typeof rawBody === 'object' ? rawBody : {});
    if (!parsed.success) {
      throw new SuperadminDataResilienceValidationException('DATA_RESILIENCE.INVALID_QUICK_BACKUP', formatResilienceZodIssues(parsed.error));
    }
    const id = randomUUID();
    const dateStamp = new Date().toISOString().slice(0, 10);
    const entry: QuickBackupCommandRecord = {
      id,
      snapshotId: id,
      snapshotName: parsed.data.snapshotName ?? `platform-snap-${dateStamp}-${id.slice(0, 6)}`,
      scope: parsed.data.backupType === 'FULL_PLATFORM' ? 'PLATFORM_FULL' : parsed.data.backupType,
      backupType: parsed.data.backupType,
      encryptionMode: 'NONE',
      dualRegionSync: false,
      reason: parsed.data.reason ?? 'On-demand local PostgreSQL dump backup',
      status: 'QUEUED',
      actorId: actor.actorId,
      actorRole: actor.roleId,
      createdAt: new Date().toISOString(),
    };
    return this.assertRepository().queueQuickBackupAsync(entry);
  }

  async runRestoreDrill(actor: SuperadminDataResilienceActor): Promise<RestoreDrillCommandRecord> {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    return this.assertRepository().runRestoreDrillAsync({
      drillId: randomUUID(),
      actorId: actor.actorId,
      actorRole: actor.roleId,
    });
  }

  async downloadBackup(actor: SuperadminDataResilienceActor, backupId: string) {
    assertSuperadminActor(actor, 'superadmin.data_resilience.manage', 'DATA_RESILIENCE.FORBIDDEN');
    if (!UUID_RE.test(String(backupId ?? '').trim())) {
      throw new SuperadminDataResilienceValidationException('DATA_RESILIENCE.INVALID_BACKUP_ID', 'backupId must be a valid UUID.');
    }
    return this.assertRepository().readVerifiedBackupFileAsync(backupId.trim());
  }
}
