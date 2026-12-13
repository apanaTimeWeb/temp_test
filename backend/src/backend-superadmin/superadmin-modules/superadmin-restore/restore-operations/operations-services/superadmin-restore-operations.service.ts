// RESPONSIBILITY: Application service for restore-operations: orchestrates SuperadminRestoreOperationsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminRestoreOperationsCommandController | SuperadminRestoreOperationsQueryController -> SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import {
  SuperadminRestoreOperationsNotFoundException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  SuperadminRestoreOperationsStoreRepository,
  type RestoreJobRecord,
  type RestoreOperationType,
} from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';

export const RestoreRequestSchema = z
  .object({
    snapshotId: z.string().uuid(),
    targetLibraryId: z.string().uuid(),
    reason: z.string().trim().min(5).max(300),
  })
  .strict();

const SnapshotIdSchema = z.string().uuid();

/**
 * superadmin-restore-operations.service implementation.
 */
@Injectable()
export class SuperadminRestoreOperationsService {
  constructor(private readonly repository: SuperadminRestoreOperationsStoreRepository) {}

  /**
   * @description Lists persisted restore operations or sandbox drills.
   */
  async list(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    operationType?: RestoreOperationType,
  ) {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    const items = await this.repository.listAsync(operationType);
    return { total: items.length, items };
  }

  /**
   * @description Validates and persists a restore or sandbox-drill execution request in PENDING_VERIFICATION state.
   */
  async executeRestore(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    rawInput: unknown,
    operationType: RestoreOperationType = 'RESTORE',
  ): Promise<RestoreJobRecord> {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = RestoreRequestSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminRestoreOperationsValidationException(
        'RESTORE.OPERATIONS.VALIDATION_FAILED',
        parsed.error.message,
      );
    }
    // Never claim RESTORED without verified snapshot lookup, checksum, and recovery execution (ISSUE-134).
    const job: RestoreJobRecord = {
      id: randomUUID(),
      snapshotId: parsed.data.snapshotId,
      targetLibraryId: parsed.data.targetLibraryId,
      operationType,
      status: 'PENDING_VERIFICATION',
      reason: parsed.data.reason,
      actorId: actor.actorId,
      checksumVerified: false,
      createdAt: new Date().toISOString(),
    };
    return this.repository.saveAsync(job);
  }

  /**
   * @description Verifies snapshot checksum state against persisted restore operation records.
   */
  async verifySnapshotChecksum(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    snapshotId: string,
  ) {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsedId = SnapshotIdSchema.safeParse(snapshotId);
    if (!parsedId.success) {
      throw new SuperadminRestoreOperationsValidationException(
        'RESTORE.OPERATIONS.INVALID_SNAPSHOT_ID',
        'snapshotId must be a valid UUID.',
      );
    }
    const updated = await this.repository.markChecksumVerifiedAsync(parsedId.data);
    if (!updated) {
      throw new SuperadminRestoreOperationsNotFoundException(
        'RESTORE.OPERATIONS.SNAPSHOT_NOT_FOUND',
        `Snapshot ${parsedId.data} was not found in restore operations records.`,
      );
    }
    return {
      snapshotId: updated.snapshotId,
      verified: updated.checksumVerified,
      status: updated.status,
      actorId: actor.actorId,
    };
  }
}
