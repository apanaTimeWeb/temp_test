// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const RestoreRequestSchema = z
  .object({
    snapshotId: z.string().trim().min(1),
    targetLibraryId: z.string().trim().min(1),
    reason: z.string().trim().min(5).max(300),
  })
  .strict();

/**
 * superadmin-restore-operations.service implementation.
 */
@Injectable()
export class SuperadminRestoreOperationsService {
  private readonly jobs: Array<{ id: string; snapshotId: string; status: string; createdAt: string }> = [];

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.restore.view')) {
      throw new ForbiddenException('RESTORE.OPERATIONS.FORBIDDEN');
    }
    return { total: this.jobs.length, items: this.jobs };
  }

  executeRestore(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.restore.execute')) {
      throw new ForbiddenException('RESTORE.OPERATIONS.FORBIDDEN');
    }
    const parsed = RestoreRequestSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const job = { id: randomUUID(), snapshotId: parsed.data.snapshotId, status: 'RESTORED', createdAt: new Date().toISOString() };
    this.jobs.unshift(job);
    return job;
  }
}
