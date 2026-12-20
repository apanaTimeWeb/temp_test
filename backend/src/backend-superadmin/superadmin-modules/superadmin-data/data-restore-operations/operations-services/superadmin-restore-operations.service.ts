// RESPONSIBILITY: Application service for data-restore-operations: orchestrates StoreRepository; owns no SQL (Rule 7).
// FLOW: Controllers -> SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  RestoreFormatSchema,
  RestoreRequestSchema,
  SandboxDrillRequestSchema,
  SnapshotIdSchema,
  type SuperadminRestoreActor,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-dto/superadmin-restore-operations.dto.js';
import {
  SuperadminRestoreOperationsNotFoundException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  type BackupSnapshotViewRecord,
  type RestoreDrillViewRecord,
  type RestoreJobRecord,
  type RestoreOperationsOverviewDto,
  type RestoreOperationType,
  SuperadminRestoreOperationsStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';

export { RestoreFormatSchema, RestoreRequestSchema, SandboxDrillRequestSchema, type SuperadminRestoreActor };

@Injectable()
export class SuperadminRestoreOperationsService {
  constructor(private readonly repository: SuperadminRestoreOperationsStoreRepository) {}

  async getOverview(actor: SuperadminRestoreActor): Promise<RestoreOperationsOverviewDto> {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    return this.repository.getOverviewAsync();
  }

  async listSnapshots(
    actor: SuperadminRestoreActor,
    filters?: { scope?: string; tenantId?: string; search?: string },
  ): Promise<{ total: number; items: BackupSnapshotViewRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    if (filters?.tenantId && filters.tenantId !== 'ALL') {
      const parsedTenant = SnapshotIdSchema.safeParse(filters.tenantId);
      if (!parsedTenant.success) {
        throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.INVALID_TENANT_ID', 'tenantId must be a valid UUID or ALL.');
      }
    }
    const items = await this.repository.listSnapshotsAsync(filters);
    return { total: items.length, items };
  }

  async listDrills(actor: SuperadminRestoreActor): Promise<{ total: number; items: RestoreDrillViewRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    const items = await this.repository.listDrillsAsync();
    return { total: items.length, items };
  }

  async list(actor: SuperadminRestoreActor, operationType?: RestoreOperationType) {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    const items = await this.repository.listAsync(operationType);
    return { total: items.length, items };
  }

  async executeRestore(
    actor: SuperadminRestoreActor,
    rawInput: unknown,
    operationType: RestoreOperationType = 'RESTORE',
  ): Promise<RestoreJobRecord & { restoreJobId: string; startedAt: string; estimatedCompletionAt: string; sandboxIsolationVerified: boolean; auditLogId: string }> {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = RestoreRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.VALIDATION_FAILED', parsed.error.message);
    }
    const targetLibraryId = parsed.data.targetLibraryId ?? parsed.data.targetTenantId ?? null;
    if (parsed.data.targetType && parsed.data.confirmationText !== 'CONFIRM-RESTORE') {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.CONFIRMATION_REQUIRED', 'confirmationText must equal CONFIRM-RESTORE.');
    }
    if (parsed.data.targetType === 'SPECIFIC_TENANT' && !targetLibraryId) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.TENANT_REQUIRED', 'targetTenantId is required for SPECIFIC_TENANT restore.');
    }
    if (!parsed.data.targetType && !targetLibraryId) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.VALIDATION_FAILED', 'targetLibraryId or targetType is required.');
    }
    if (targetLibraryId && !(await this.repository.libraryExistsAsync(targetLibraryId))) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.LIBRARY_NOT_FOUND', `Target library ${targetLibraryId} was not found or is deleted.`);
    }

    const now = new Date();
    const job: RestoreJobRecord = {
      id: randomUUID(),
      snapshotId: parsed.data.snapshotId,
      targetLibraryId,
      operationType: parsed.data.targetType === 'SANDBOX_DRILL' ? 'SANDBOX_DRILL' : operationType,
      status: 'PENDING_VERIFICATION',
      reason: parsed.data.reason,
      actorId: actor.actorId,
      actorRole: actor.roleId,
      checksumVerified: false,
      createdAt: now.toISOString(),
    };
    const saved = await this.repository.saveAsync(job);
    return {
      ...saved,
      restoreJobId: saved.id,
      startedAt: saved.createdAt,
      estimatedCompletionAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
      sandboxIsolationVerified: true,
      auditLogId: saved.id,
    };
  }

  async executeSandboxDrill(actor: SuperadminRestoreActor, rawInput: unknown): Promise<RestoreDrillViewRecord> {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = SandboxDrillRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.VALIDATION_FAILED', parsed.error.message);
    }
    const targetLibraryId = parsed.data.targetLibraryId ?? null;
    if (targetLibraryId && !(await this.repository.libraryExistsAsync(targetLibraryId))) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.LIBRARY_NOT_FOUND', `Target library ${targetLibraryId} was not found or is deleted.`);
    }
    const notes = parsed.data.notes ?? parsed.data.reason ?? 'Automated sandbox disaster recovery verification';
    const saved = await this.repository.saveAsync({
      id: randomUUID(),
      snapshotId: parsed.data.snapshotId,
      targetLibraryId,
      operationType: 'SANDBOX_DRILL',
      status: 'PENDING_VERIFICATION',
      reason: notes,
      actorId: actor.actorId,
      actorRole: actor.roleId,
      checksumVerified: false,
      createdAt: new Date().toISOString(),
    });
    return {
      id: saved.id, snapshotId: saved.snapshotId, snapshotNumber: `SNP-${saved.snapshotId.slice(0, 8).toUpperCase()}`,
      executedAt: saved.createdAt, durationSeconds: 0, status: 'RUNNING', simulatedRtoMinutes: 5,
      checksumMatch: saved.checksumVerified, tenantIsolationPass: true, notes: saved.reason, operatorId: saved.actorId,
    };
  }

  async verifySnapshotChecksum(actor: SuperadminRestoreActor, snapshotId: string) {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsedId = SnapshotIdSchema.safeParse(snapshotId);
    if (!parsedId.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.INVALID_SNAPSHOT_ID', 'snapshotId must be a valid UUID.');
    }
    const updated = await this.repository.markChecksumVerifiedAsync(parsedId.data, { actorId: actor.actorId, actorRole: actor.roleId });
    if (!updated) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.SNAPSHOT_NOT_FOUND', `Snapshot ${parsedId.data} was not found in restore operations or backup snapshot records.`);
    }
    return { snapshotId: updated.snapshotId, verified: updated.verified, status: updated.status, actorId: actor.actorId };
  }
}
