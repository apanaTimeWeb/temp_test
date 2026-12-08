// FLOW: Controller -> Service -> Repository
import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';

export const ImportBatchSchema = z
  .object({
    libraryId: z.string().trim().min(1),
    entityType: z.enum(['MEMBERS', 'SEATS', 'BOOKS']),
    rowCount: z.coerce.number().int().min(1).max(100000),
  })
  .strict();

/**
 * superadmin-import-migration.service implementation.
 */
@Injectable()
export class SuperadminImportMigrationService {
  private readonly batches: Array<{ id: string; libraryId: string; entityType: string; rowCount: number; status: string }> = [];

  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.import.view')) {
      throw new ForbiddenException('IMPORT.MIGRATION.FORBIDDEN');
    }
    return { total: this.batches.length, items: this.batches };
  }

  submit(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    if (!actor?.actorId || (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') || !actor.permissions.includes('superadmin.import.create')) {
      throw new ForbiddenException('IMPORT.MIGRATION.FORBIDDEN');
    }
    const parsed = ImportBatchSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const batch = { id: randomUUID(), ...parsed.data, status: 'VALIDATED' };
    this.batches.unshift(batch);
    return batch;
  }
}
