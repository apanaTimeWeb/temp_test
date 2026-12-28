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
  SuperadminRestoreOperationsConflictException,
  SuperadminRestoreOperationsNotFoundException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  formatRestoreZodIssues,
  sanitizeVerifyError,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-helpers.js';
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

  private async runArtifactVerification(actor: SuperadminRestoreActor, snapshotId: string) {
    const artifact = await this.repository.findSnapshotArtifactAsync(snapshotId);
    if (!artifact) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.SNAPSHOT_NOT_FOUND', `Snapshot ${snapshotId} was not found.`);
    }
    if (!artifact.storageLocation || artifact.status !== 'COMPLETED') {
      throw new SuperadminRestoreOperationsConflictException(
        'RESTORE.OPERATIONS.ARTIFACT_MISSING',
        `Snapshot ${snapshotId} has no completed local backup archive on disk.`,
      );
    }
    let result;
    try {
      result = await this.repository.verifyDumpFileAsync(artifact.storageLocation, artifact.sha256Checksum);
    } catch (err) {
      await this.repository.markChecksumVerifiedAsync(snapshotId, { actorId: actor.actorId, actorRole: actor.roleId }, 'FAILED').catch(() => undefined);
      throw new SuperadminRestoreOperationsConflictException(
        'RESTORE.OPERATIONS.ARCHIVE_UNREADABLE',
        sanitizeVerifyError(err),
      );
    }
    if (!result.checksumMatch) {
      await this.repository.markChecksumVerifiedAsync(snapshotId, { actorId: actor.actorId, actorRole: actor.roleId }, 'FAILED').catch(() => undefined);
      throw new SuperadminRestoreOperationsConflictException(
        'RESTORE.OPERATIONS.CHECKSUM_MISMATCH',
        `SHA-256 checksum mismatch for snapshot ${snapshotId}.`,
      );
    }
    return result;
  }

  async executeRestore(
    actor: SuperadminRestoreActor,
    rawInput: unknown,
    operationType: RestoreOperationType = 'RESTORE',
  ): Promise<RestoreJobRecord & { restoreJobId: string; startedAt: string; estimatedCompletionAt: string; sandboxIsolationVerified: boolean; auditLogId: string }> {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = RestoreRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.VALIDATION_FAILED', formatRestoreZodIssues(parsed.error));
    }
    const targetLibraryId = parsed.data.targetLibraryId ?? parsed.data.targetTenantId ?? null;
    if (parsed.data.confirmationText !== 'CONFIRM-RESTORE') {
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

    const verified = await this.runArtifactVerification(actor, parsed.data.snapshotId);
    const isDrill = parsed.data.targetType === 'SANDBOX_DRILL' || operationType === 'SANDBOX_DRILL';
    const now = new Date();
    const job: RestoreJobRecord = {
      id: randomUUID(),
      snapshotId: parsed.data.snapshotId,
      targetLibraryId,
      operationType: isDrill ? 'SANDBOX_DRILL' : operationType,
      status: 'VERIFIED_READY',
      reason: `${parsed.data.reason} [Verification only: SHA-256 & ${verified.tableEntries} tables via pg_restore --list; destructive restore not executed]`,
      actorId: actor.actorId,
      actorRole: actor.roleId,
      checksumVerified: true,
      createdAt: now.toISOString(),
    };
    const saved = await this.repository.saveAsync(job);
    return {
      ...saved,
      restoreJobId: saved.id,
      startedAt: saved.createdAt,
      estimatedCompletionAt: '',
      sandboxIsolationVerified: false,
      auditLogId: saved.id,
    };
  }

  async executeSandboxDrill(actor: SuperadminRestoreActor, rawInput: unknown): Promise<RestoreDrillViewRecord> {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = SandboxDrillRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.VALIDATION_FAILED', formatRestoreZodIssues(parsed.error));
    }
    const targetLibraryId = parsed.data.targetLibraryId ?? null;
    if (targetLibraryId && !(await this.repository.libraryExistsAsync(targetLibraryId))) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.LIBRARY_NOT_FOUND', `Target library ${targetLibraryId} was not found or is deleted.`);
    }
    const verified = await this.runArtifactVerification(actor, parsed.data.snapshotId);
    const baseNotes = parsed.data.notes ?? parsed.data.reason ?? 'Archive integrity verification drill';
    const saved = await this.repository.saveAsync({
      id: randomUUID(),
      snapshotId: parsed.data.snapshotId,
      targetLibraryId,
      operationType: 'SANDBOX_DRILL',
      status: 'VERIFIED_READY',
      reason: `${baseNotes} [Archive verification only — SHA-256 OK, ${verified.tableEntries} tables / ${verified.entryCount} entries; isolated DB restore not executed]`,
      actorId: actor.actorId,
      actorRole: actor.roleId,
      checksumVerified: true,
      createdAt: new Date().toISOString(),
    });
    return {
      id: saved.id, snapshotId: saved.snapshotId, snapshotNumber: `SNP-${saved.snapshotId.slice(0, 8).toUpperCase()}`,
      executedAt: saved.createdAt, durationSeconds: verified.durationSeconds, status: 'VERIFICATION_ONLY',
      simulatedRtoMinutes: Math.max(1, Math.ceil(verified.durationSeconds / 60)),
      checksumMatch: true, tenantIsolationPass: false, notes: saved.reason, operatorId: saved.actorId,
    };
  }

  async verifySnapshotChecksum(actor: SuperadminRestoreActor, snapshotId: string) {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsedId = SnapshotIdSchema.safeParse(snapshotId);
    if (!parsedId.success) {
      throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.INVALID_SNAPSHOT_ID', 'snapshotId must be a valid UUID.');
    }
    const result = await this.runArtifactVerification(actor, parsedId.data);
    const updated = await this.repository.markChecksumVerifiedAsync(
      parsedId.data,
      { actorId: actor.actorId, actorRole: actor.roleId },
      'VERIFIED',
    );
    if (!updated) {
      throw new SuperadminRestoreOperationsNotFoundException('RESTORE.OPERATIONS.SNAPSHOT_NOT_FOUND', `Snapshot ${parsedId.data} was not found in restore operations or backup snapshot records.`);
    }
    return {
      snapshotId: updated.snapshotId,
      verified: true,
      status: 'VERIFIED',
      actualSha256: result.actualSha256,
      tableEntries: result.tableEntries,
      entryCount: result.entryCount,
      actorId: actor.actorId,
    };
  }
}
