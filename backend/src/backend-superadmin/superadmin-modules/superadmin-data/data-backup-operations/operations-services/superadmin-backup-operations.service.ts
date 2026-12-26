// RESPONSIBILITY: Application service for backup-operations: enforces RBAC, validates trigger/schedule payloads, and orchestrates SuperadminBackupOperationsStoreRepository.
// FLOW: Controllers -> SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { computeNextCronRunIso } from '@/core/scheduler/core-cron-matcher.helper.js';
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_BACKUP_OPERATIONS_ERRORS,
  SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import type { SuperadminBackupOperationsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-filter.dto.js';
import {
  BackupScheduleCreateSchema,
  BackupScheduleToggleSchema,
  BackupScheduleUpdateSchema,
  BackupTriggerSchema,
  type SuperadminBackupOperationsActor,
  formatZodIssues,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-zod.dto.js';
import {
  SuperadminBackupOperationsInternalException,
  SuperadminBackupOperationsNotFoundException,
  SuperadminBackupOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import {
  type BackupOperationRecord,
  SuperadminBackupOperationsStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';
import { sanitizeBackupExecutionError } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store-helpers.js';

export {
  BackupScheduleCreateSchema,
  BackupScheduleToggleSchema,
  BackupScheduleUpdateSchema,
  BackupTriggerSchema,
  type SuperadminBackupOperationsActor,
};

/** Application service for backup execution triggers and schedule management. */
@Injectable()
export class SuperadminBackupOperationsService {
  constructor(@Optional() private readonly repository?: SuperadminBackupOperationsStoreRepository) {}

  private assertRepository(): SuperadminBackupOperationsStoreRepository {
    if (!this.repository) throw new SuperadminBackupOperationsInternalException('Backup operations repository is not available');
    return this.repository;
  }

  /** Lists backup operation records matching optional filters. */
  async list(
    actor: SuperadminBackupOperationsActor,
    filter?: Pick<SuperadminBackupOperationsFilterDto, 'scope' | 'status' | 'libraryId'>,
  ): Promise<{ total: number; items: BackupOperationRecord[] }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const items = await this.assertRepository().listAsync({
      scope: filter?.scope,
      status: filter?.status,
      libraryId: filter?.libraryId,
    });
    return { total: items.length, items };
  }

  /** Lists persisted backup schedules. */
  async listSchedules(
    actor: SuperadminBackupOperationsActor,
    filter?: Pick<SuperadminBackupOperationsFilterDto, 'scope' | 'libraryId'>,
  ): Promise<{ total: number; items: BackupOperationRecord[] }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const items = await this.assertRepository().listAsync({
      kind: 'SCHEDULE',
      scope: filter?.scope,
      libraryId: filter?.libraryId,
    });
    return { total: items.length, items };
  }

  /** Triggers a real local pg_dump backup, verifies SHA-256 + pg_restore --list, and records COMPLETED or FAILED honestly. */
  async trigger(actor: SuperadminBackupOperationsActor, rawInput: unknown): Promise<BackupOperationRecord> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const parsed = BackupTriggerSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(formatZodIssues(parsed.error));
    }
    const repo = this.assertRepository();
    const id = randomUUID();
    const now = new Date().toISOString();
    const snapshotNumber = `SNP-${id.slice(0, 8).toUpperCase()}`;
    try {
      const artifact = await repo.runLocalBackupAsync(id, { scope: parsed.data.scope, libraryId: parsed.data.libraryId ?? null });
      const entry: BackupOperationRecord = {
        id,
        kind: 'EXECUTION',
        scope: parsed.data.scope,
        storageTarget: 'LOCAL_DISK',
        encryptionStandard: 'NONE',
        encryptionMode: 'NONE',
        libraryId: parsed.data.libraryId,
        snapshotLabel: parsed.data.snapshotLabel,
        snapshotNumber,
        dualCloudSync: false,
        includeAuditLogs: parsed.data.includeAuditLogs,
        reason: parsed.data.reason,
        verificationStatus: 'VERIFIED',
        sizeBytes: artifact.sizeBytes,
        sha256Checksum: artifact.sha256Checksum,
        storageLocation: artifact.storageLocation,
        totalRecords: artifact.dumpEntryCount,
        durationSeconds: artifact.durationSeconds,
        databaseVersion: artifact.databaseVersion,
        lastRunTimestamp: now,
        lastRunStatus: 'VERIFIED',
        status: 'COMPLETED',
        createdAt: now,
      };
      return repo.saveAsync(entry, {
        actorId: actor.actorId,
        operation: 'BACKUP.OPERATION.COMPLETED',
        detail: parsed.data.reason || `Completed local pg_dump ${snapshotNumber} (${artifact.sizeBytes} bytes)`,
      });
    } catch (err) {
      const failureEntry: BackupOperationRecord = {
        id,
        kind: 'EXECUTION',
        scope: parsed.data.scope,
        storageTarget: 'LOCAL_DISK',
        encryptionStandard: 'NONE',
        encryptionMode: 'NONE',
        libraryId: parsed.data.libraryId,
        snapshotLabel: parsed.data.snapshotLabel,
        snapshotNumber,
        dualCloudSync: false,
        includeAuditLogs: parsed.data.includeAuditLogs,
        reason: parsed.data.reason,
        verificationStatus: 'FAILED',
        lastRunTimestamp: now,
        lastRunStatus: 'FAILED',
        status: 'FAILED',
        createdAt: now,
      };
      const safeError = sanitizeBackupExecutionError(err);
      await repo.saveAsync(failureEntry, {
        actorId: actor.actorId,
        operation: 'BACKUP.OPERATION.FAILED',
        detail: safeError,
      }).catch(() => undefined);
      throw new SuperadminBackupOperationsInternalException(safeError);
    }
  }

  /** Streams a verified local backup dump file for an authorized superadmin. */
  async downloadBackup(
    actor: SuperadminBackupOperationsActor,
    backupId: string,
  ): Promise<{ buffer: Buffer; fileName: string; sha256Checksum: string | null }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const cleanId = String(backupId ?? '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cleanId)) {
      throw new SuperadminBackupOperationsValidationException('BACKUP.ID.INVALID_UUID');
    }
    return this.assertRepository().readVerifiedBackupFileAsync(cleanId);
  }

  /** Creates a persistent backup schedule. */
  async createSchedule(actor: SuperadminBackupOperationsActor, rawInput: unknown): Promise<BackupOperationRecord> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const parsed = BackupScheduleCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(formatZodIssues(parsed.error));
    }
    const enabled = parsed.data.enabled ?? parsed.data.isActive ?? true;
    const now = new Date().toISOString();
    const entry: BackupOperationRecord = {
      id: randomUUID(),
      kind: 'SCHEDULE',
      name: parsed.data.name,
      frequency: parsed.data.frequency ?? 'DAILY',
      cronExpression: parsed.data.cronExpression,
      enabled,
      isActive: enabled,
      scope: parsed.data.scope,
      storageTarget: parsed.data.storageTarget ?? 'LOCAL_DISK',
      retentionDays: parsed.data.retentionDays ?? 30,
      encryptionStandard: parsed.data.encryptionStandard ?? 'NONE',
      libraryId: parsed.data.libraryId,
      status: enabled ? 'ACTIVE' : 'PAUSED',
      ...(enabled ? { nextRunTimestamp: computeNextCronRunIso(parsed.data.cronExpression) ?? 'Scheduled' } : {}),
      createdAt: now,
      updatedAt: now,
    };
    return this.assertRepository().saveAsync(entry, {
      actorId: actor.actorId,
      operation: 'BACKUP.SCHEDULE.CREATED',
      detail: `Created backup schedule ${entry.name}`,
    });
  }

  /** Updates an existing backup schedule by ID (rejects non-schedule execution IDs). */
  async updateSchedule(
    actor: SuperadminBackupOperationsActor,
    scheduleId: string,
    rawInput: unknown,
  ): Promise<BackupOperationRecord> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const cleanId = scheduleId.trim();
    if (!cleanId) throw new SuperadminBackupOperationsValidationException('BACKUP.SCHEDULE_ID.REQUIRED');
    const parsed = BackupScheduleUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(formatZodIssues(parsed.error));
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing || existing.kind !== 'SCHEDULE') {
      throw new SuperadminBackupOperationsNotFoundException(cleanId);
    }
    const nextScope = parsed.data.scope ?? existing.scope;
    const nextLibraryId = parsed.data.libraryId ?? existing.libraryId;
    if (nextScope === 'TENANT_SNAPSHOT' && !nextLibraryId) {
      throw new SuperadminBackupOperationsValidationException('libraryId UUID is required for TENANT_SNAPSHOT');
    }
    const nextEnabled = parsed.data.enabled ?? parsed.data.isActive ?? existing.enabled ?? existing.isActive ?? true;
    const updated: BackupOperationRecord = {
      ...existing,
      name: parsed.data.name ?? existing.name,
      frequency: parsed.data.frequency ?? existing.frequency,
      cronExpression: parsed.data.cronExpression ?? existing.cronExpression,
      scope: nextScope,
      storageTarget: parsed.data.storageTarget ?? existing.storageTarget,
      retentionDays: parsed.data.retentionDays ?? existing.retentionDays,
      encryptionStandard: parsed.data.encryptionStandard ?? existing.encryptionStandard,
      libraryId: nextLibraryId,
      enabled: nextEnabled,
      isActive: nextEnabled,
      status: nextEnabled ? 'ACTIVE' : 'PAUSED',
      nextRunTimestamp: nextEnabled ? (computeNextCronRunIso(parsed.data.cronExpression ?? existing.cronExpression ?? '') ?? existing.nextRunTimestamp ?? 'Scheduled') : undefined,
      updatedAt: new Date().toISOString(),
    };
    return repo.saveAsync(updated, {
      actorId: actor.actorId,
      operation: 'BACKUP.SCHEDULE.UPDATED',
      detail: `Updated backup schedule ${updated.name ?? updated.id}`,
    });
  }

  /** Toggles an existing backup schedule's enabled/paused state (idempotent when desired state is supplied). */
  async toggleSchedule(
    actor: SuperadminBackupOperationsActor,
    scheduleId: string,
    rawBody?: unknown,
  ): Promise<{ scheduleId: string; enabled: boolean; status: string; toggledAt: string; actorId: string }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const cleanId = scheduleId.trim();
    if (!cleanId) throw new SuperadminBackupOperationsValidationException('BACKUP.SCHEDULE_ID.REQUIRED');
    const parsedBody = BackupScheduleToggleSchema.safeParse(rawBody ?? {});
    if (!parsedBody.success) {
      throw new SuperadminBackupOperationsValidationException(formatZodIssues(parsedBody.error));
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing || existing.kind !== 'SCHEDULE') {
      throw new SuperadminBackupOperationsNotFoundException(cleanId);
    }
    const desired = parsedBody.data.isActive ?? parsedBody.data.enabled;
    const nextEnabled = desired ?? !(existing.enabled ?? existing.isActive ?? existing.status === 'ACTIVE');
    const toggledAt = new Date().toISOString();
    const saved = await repo.saveAsync(
      {
        ...existing,
        enabled: nextEnabled,
        isActive: nextEnabled,
        status: nextEnabled ? 'ACTIVE' : 'PAUSED',
        nextRunTimestamp: nextEnabled ? (computeNextCronRunIso(existing.cronExpression ?? '') ?? existing.nextRunTimestamp ?? 'Scheduled') : undefined,
        updatedAt: toggledAt,
      },
      {
        actorId: actor.actorId,
        operation: 'BACKUP.SCHEDULE.TOGGLED',
        detail: `Schedule ${existing.name ?? existing.id} ${nextEnabled ? 'ACTIVE' : 'PAUSED'}`,
      },
    );
    return { scheduleId: saved.id, enabled: nextEnabled, status: saved.status, toggledAt, actorId: actor.actorId };
  }

  async listLibraries(actor: SuperadminBackupOperationsActor): Promise<{ items: Array<{ id: string; name: string; code: string }> }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    return { items: await this.assertRepository().listLibrariesAsync() };
  }

  async deleteSchedule(actor: SuperadminBackupOperationsActor, scheduleId: string): Promise<{ id: string; deleted: true; deletedAt: string }> {
    assertSuperadminActor(actor, SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER, SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN);
    const cleanId = scheduleId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cleanId)) throw new SuperadminBackupOperationsValidationException('BACKUP.SCHEDULE_ID.INVALID_UUID');
    return this.assertRepository().deleteScheduleAsync(cleanId, actor.actorId);
  }
}
