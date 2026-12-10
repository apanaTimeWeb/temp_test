// RESPONSIBILITY: Application service for backup-operations (backup operations): orchestrates SuperadminBackupOperationsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminBackupOperationsCommandController | SuperadminBackupOperationsQueryController -> SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminBackupOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/operations-repositories/superadmin-backup-operations-store.repository.js';

export const BackupTriggerSchema = z
  .object({
    scope: z.enum(['PLATFORM_FULL', 'TENANT_SNAPSHOT']),
    libraryId: z.string().uuid().optional(),
  })
  .strict()
  .refine((v) => v.scope !== 'TENANT_SNAPSHOT' || Boolean(v.libraryId), {
    message: 'libraryId UUID is required for TENANT_SNAPSHOT',
  });

/**
 * superadmin-backup-operations.service implementation.
 */
@Injectable()
export class SuperadminBackupOperationsService {
  constructor(
    @Optional()
    private readonly repository: SuperadminBackupOperationsStoreRepository = new SuperadminBackupOperationsStoreRepository(),
  ) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.backup.view', 'BACKUP.OPERATIONS.FORBIDDEN');
    const items = this.repository.list();
    return { total: items.length, items };
  }

  /**
   * @description Executes trigger operation.
   * @returns Operation result.
   */
  trigger(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.backup.trigger', 'BACKUP.OPERATIONS.FORBIDDEN');
    const parsed = BackupTriggerSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    // Fail-closed status: never report COMPLETED until durable storage & checksum proof exists (ISSUE-058).
    const entry = { id: randomUUID(), scope: parsed.data.scope, status: 'QUEUED', createdAt: new Date().toISOString() };
    this.repository.save(entry);
    return entry;
  }

  /**
   * @description Executes toggleSchedule operation.
   * @returns Operation result.
   */
  toggleSchedule(actor: { actorId: string; roleId: string; permissions: readonly string[] }, scheduleId: string) {
    assertSuperadminActor(actor, 'superadmin.backup.trigger', 'BACKUP.OPERATIONS.FORBIDDEN');
    const cleanId = scheduleId.trim();
    if (!cleanId) throw new BadRequestException('BACKUP.SCHEDULE_ID.REQUIRED');
    return { scheduleId: cleanId, toggledAt: new Date().toISOString(), actorId: actor.actorId };
  }
}
