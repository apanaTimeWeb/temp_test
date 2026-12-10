// RESPONSIBILITY: Application service for import-migration (import migration): orchestrates SuperadminImportMigrationStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminImportMigrationCommandController | SuperadminImportMigrationQueryController -> SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository

import { randomUUID } from 'node:crypto';

import { BadRequestException, Injectable, Optional } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminImportMigrationStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-import/import-migration/migration-repositories/superadmin-import-migration-store.repository.js';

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
  constructor(
    @Optional()
    private readonly repository: SuperadminImportMigrationStoreRepository = new SuperadminImportMigrationStoreRepository(),
  ) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: { actorId: string; roleId: string; permissions: readonly string[] }) {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const items = this.repository.list();
    return { total: items.length, items };
  }

  /**
   * @description Executes submit operation.
   * @returns Operation result.
   */
  submit(actor: { actorId: string; roleId: string; permissions: readonly string[] }, rawInput: unknown) {
    assertSuperadminActor(actor, 'superadmin.import.create', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsed = ImportBatchSchema.safeParse(rawInput);
    if (!parsed.success) throw new BadRequestException(parsed.error.message);
    const batch = { id: randomUUID(), ...parsed.data, status: 'VALIDATED' };
    this.repository.save(batch);
    return batch;
  }
}
