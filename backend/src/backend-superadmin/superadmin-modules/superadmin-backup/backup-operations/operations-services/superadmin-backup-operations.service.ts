// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const BackupTriggerSchema = z
  .object({
    scope: z.enum(['PLATFORM_FULL', 'TENANT_SNAPSHOT']),
    libraryId: z.string().trim().optional(),
  })
  .strict();

/**
 * superadmin-backup-operations.service implementation.
 */
@Injectable()
export class SuperadminBackupOperationsService {
  private readonly backups: Array<{ id: string; scope: string; status: string; createdAt: string }> = [];

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.backup.view')) {
      throw new ForbiddenException('BACKUP.OPERATIONS.FORBIDDEN');
    }
    return { total: this.backups.length, items: this.backups };
  }

  trigger(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.backup.trigger')) {
      throw new ForbiddenException('BACKUP.OPERATIONS.FORBIDDEN');
    }
    const parsed = BackupTriggerSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const entry = { id: randomUUID(), scope: parsed.data.scope, status: 'COMPLETED', createdAt: new Date().toISOString() };
    this.backups.unshift(entry);
    return entry;
  }
}
