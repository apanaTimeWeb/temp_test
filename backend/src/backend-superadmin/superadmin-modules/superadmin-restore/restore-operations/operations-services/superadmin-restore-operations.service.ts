// RESPONSIBILITY: Application service for restore-operations (restore operations): orchestrates SuperadminRestoreOperationsStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminRestoreOperationsCommandController | SuperadminRestoreOperationsQueryController -> SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminRestoreOperationsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/operations-repositories/superadmin-restore-operations-store.repository.js';

export const RestoreRequestSchema = z
  .object({
    snapshotId: z.string().uuid(),
    targetLibraryId: z.string().uuid(),
    reason: z.string().trim().min(5).max(300),
  })
  .strict();

/**
 * superadmin-restore-operations.service implementation.
 */
@Injectable()
export class SuperadminRestoreOperationsService {
  constructor(
    @Optional()
    private readonly repository: SuperadminRestoreOperationsStoreRepository = new SuperadminRestoreOperationsStoreRepository(),
  ) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.restore.view', 'RESTORE.OPERATIONS.FORBIDDEN');
    const items = this.repository.list();
    return { total: items.length, items };
  }

  /**
   * @description Executes executeRestore operation.
   * @returns Operation result.
   */
  executeRestore(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.restore.execute', 'RESTORE.OPERATIONS.FORBIDDEN');
    const parsed = RestoreRequestSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    // Never claim RESTORED without verified snapshot lookup, checksum, and recovery execution (ISSUE-134).
    const job = { id: randomUUID(), snapshotId: parsed.data.snapshotId, status: 'PENDING_VERIFICATION', createdAt: new Date().toISOString() };
    this.repository.save(job);
    return job;
  }
}
