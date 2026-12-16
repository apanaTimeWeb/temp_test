// RESPONSIBILITY: Application service for backup-operations: enforces RBAC, validates trigger/schedule payloads, and orchestrates SuperadminBackupOperationsStoreRepository.
// FLOW: Controllers -> SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SUPERADMIN_BACKUP_OPERATIONS_ERRORS,
  SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS,
  SUPERADMIN_BACKUP_SCOPES,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-constants/superadmin-backup-operations-constants.js';
import type { SuperadminBackupOperationsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-dto/superadmin-backup-operations-filter.dto.js';
import {
  SuperadminBackupOperationsInternalException,
  SuperadminBackupOperationsNotFoundException,
  SuperadminBackupOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-exceptions/superadmin-backup-operations-exceptions.js';
import {
  type BackupOperationRecord,
  SuperadminBackupOperationsStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';

export const BackupTriggerSchema = z
  .object({
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES),
    libraryId: z.string().uuid().optional(),
    snapshotLabel: z.string().trim().min(3).max(64).optional(),
    dualCloudSync: z.boolean().optional(),
    includeAuditLogs: z.boolean().optional(),
    reason: z.string().trim().min(5).max(255).optional(),
  })
  .strict()
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId), {
    message: 'libraryId UUID is required for TENANT_SNAPSHOT',
  });

export const BackupScheduleCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    cronExpression: z.string().trim().min(5).max(64),
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES),
    libraryId: z.string().uuid().optional(),
    enabled: z.boolean().optional(),
    isActive: z.boolean().optional(),
    frequency: z.enum(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY']).optional(),
    storageTarget: z.enum(['DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE', 'AWS_S3_STANDARD']).optional(),
    retentionDays: z.coerce.number().int().min(1).max(3650).optional(),
    encryptionStandard: z.enum(['AES_256_GCM', 'CHACHA20']).optional(),
  })
  .strict()
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId), {
    message: 'libraryId UUID is required for TENANT_SNAPSHOT',
  });

export const BackupScheduleUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    cronExpression: z.string().trim().min(5).max(64).optional(),
    scope: z.enum(SUPERADMIN_BACKUP_SCOPES).optional(),
    libraryId: z.string().uuid().optional(),
    enabled: z.boolean().optional(),
    isActive: z.boolean().optional(),
    frequency: z.enum(['HOURLY_WAL', 'DAILY', 'TWICE_DAILY', 'WEEKLY']).optional(),
    storageTarget: z.enum(['DUAL_REGION', 'PRIMARY_ONLY', 'GLACIER_ARCHIVE', 'AWS_S3_STANDARD']).optional(),
    retentionDays: z.coerce.number().int().min(1).max(3650).optional(),
    encryptionStandard: z.enum(['AES_256_GCM', 'CHACHA20']).optional(),
  })
  .strict();

export interface SuperadminBackupOperationsActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for backup execution triggers and schedule management.
 */
@Injectable()
export class SuperadminBackupOperationsService {
  constructor(@Optional() private readonly repository?: SuperadminBackupOperationsStoreRepository) {}

  private assertRepository(): SuperadminBackupOperationsStoreRepository {
    if (!this.repository) {
      throw new SuperadminBackupOperationsInternalException('Backup operations repository is not available');
    }
    return this.repository;
  }

  /**
   * Lists backup operation records matching optional filters.
   */
  async list(
    actor: SuperadminBackupOperationsActor,
    filter?: Pick<SuperadminBackupOperationsFilterDto, 'scope' | 'status' | 'libraryId'>,
  ): Promise<{ total: number; items: BackupOperationRecord[] }> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const items = await this.assertRepository().listAsync({
      scope: filter?.scope,
      status: filter?.status,
      libraryId: filter?.libraryId,
    });
    return { total: items.length, items };
  }

  /**
   * Lists persisted backup schedules.
   */
  async listSchedules(
    actor: SuperadminBackupOperationsActor,
    filter?: Pick<SuperadminBackupOperationsFilterDto, 'scope' | 'libraryId'>,
  ): Promise<{ total: number; items: BackupOperationRecord[] }> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.VIEW,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const items = await this.assertRepository().listAsync({
      kind: 'SCHEDULE',
      scope: filter?.scope,
      libraryId: filter?.libraryId,
    });
    return { total: items.length, items };
  }

  /**
   * Triggers a backup operation in fail-closed QUEUED state.
   */
  async trigger(actor: SuperadminBackupOperationsActor, rawInput: unknown): Promise<BackupOperationRecord> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const parsed = BackupTriggerSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(parsed.error.message);
    }
    // Fail-closed status: never report COMPLETED until durable storage & checksum proof exists (ISSUE-058).
    const entry: BackupOperationRecord = {
      id: randomUUID(),
      kind: 'EXECUTION',
      scope: parsed.data.scope,
      libraryId: parsed.data.libraryId,
      snapshotLabel: parsed.data.snapshotLabel,
      dualCloudSync: parsed.data.dualCloudSync,
      includeAuditLogs: parsed.data.includeAuditLogs,
      reason: parsed.data.reason,
      status: 'QUEUED',
      createdAt: new Date().toISOString(),
    };
    return this.assertRepository().saveAsync(entry, {
      actorId: actor.actorId,
      operation: 'BACKUP.OPERATION.QUEUED',
      detail: parsed.data.reason || `Queued ${parsed.data.scope} backup snapshot`,
    });
  }

  /**
   * Creates a persistent backup schedule.
   */
  async createSchedule(actor: SuperadminBackupOperationsActor, rawInput: unknown): Promise<BackupOperationRecord> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const parsed = BackupScheduleCreateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(parsed.error.message);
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
      storageTarget: parsed.data.storageTarget ?? 'DUAL_REGION',
      retentionDays: parsed.data.retentionDays ?? 30,
      encryptionStandard: parsed.data.encryptionStandard ?? 'AES_256_GCM',
      libraryId: parsed.data.libraryId,
      status: enabled ? 'ACTIVE' : 'PAUSED',
      nextRunTimestamp: 'Scheduled',
      createdAt: now,
      updatedAt: now,
    };
    return this.assertRepository().saveAsync(entry, {
      actorId: actor.actorId,
      operation: 'BACKUP.SCHEDULE.CREATED',
      detail: `Created backup schedule ${entry.name}`,
    });
  }

  /**
   * Updates an existing backup schedule by ID.
   */
  async updateSchedule(
    actor: SuperadminBackupOperationsActor,
    scheduleId: string,
    rawInput: unknown,
  ): Promise<BackupOperationRecord> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const cleanId = scheduleId.trim();
    if (!cleanId) {
      throw new SuperadminBackupOperationsValidationException('BACKUP.SCHEDULE_ID.REQUIRED');
    }
    const parsed = BackupScheduleUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBackupOperationsValidationException(parsed.error.message);
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing) {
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
      updatedAt: new Date().toISOString(),
    };
    return repo.saveAsync(updated, {
      actorId: actor.actorId,
      operation: 'BACKUP.SCHEDULE.UPDATED',
      detail: `Updated backup schedule ${updated.name ?? updated.id}`,
    });
  }

  /**
   * Toggles an existing backup schedule's enabled/paused state in PostgreSQL.
   */
  async toggleSchedule(
    actor: SuperadminBackupOperationsActor,
    scheduleId: string,
  ): Promise<{ scheduleId: string; enabled: boolean; status: string; toggledAt: string; actorId: string }> {
    assertSuperadminActor(
      actor,
      SUPERADMIN_BACKUP_OPERATIONS_PERMISSIONS.TRIGGER,
      SUPERADMIN_BACKUP_OPERATIONS_ERRORS.FORBIDDEN,
    );
    const cleanId = scheduleId.trim();
    if (!cleanId) {
      throw new SuperadminBackupOperationsValidationException('BACKUP.SCHEDULE_ID.REQUIRED');
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminBackupOperationsNotFoundException(cleanId);
    }
    const nextEnabled = !(existing.enabled ?? existing.isActive ?? existing.status === 'ACTIVE');
    const toggledAt = new Date().toISOString();
    const saved = await repo.saveAsync(
      {
        ...existing,
        enabled: nextEnabled,
        isActive: nextEnabled,
        status: nextEnabled ? 'ACTIVE' : 'PAUSED',
        updatedAt: toggledAt,
      },
      {
        actorId: actor.actorId,
        operation: 'BACKUP.SCHEDULE.TOGGLED',
        detail: `Schedule ${existing.name ?? existing.id} ${nextEnabled ? 'ACTIVE' : 'PAUSED'}`,
      },
    );
    return {
      scheduleId: saved.id,
      enabled: nextEnabled,
      status: saved.status,
      toggledAt,
      actorId: actor.actorId,
    };
  }
}
