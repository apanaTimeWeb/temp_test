// RESPONSIBILITY: Application service for import-migration (import migration): orchestrates SuperadminImportMigrationStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminImportMigrationCommandController | SuperadminImportMigrationQueryController -> SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminImportMigrationConflictException,
  SuperadminImportMigrationInternalException,
  SuperadminImportMigrationNotFoundException,
  SuperadminImportMigrationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import {
  ImportBatchRecord,
  ImportOverviewMetrics,
  SuperadminImportMigrationStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';

export const ImportBatchSchema = z
  .object({
    libraryId: z.string().trim().min(1).max(128),
    entityType: z.enum(['MEMBERS', 'SEATS', 'BOOKS']),
    rowCount: z.coerce.number().int().min(1).max(100000),
  })
  .strict();

export const ImportBatchCommitSchema = z
  .object({
    batchId: z.string().uuid(),
  })
  .strict();

export const ImportBatchFilterSchema = z
  .object({
    libraryId: z.string().trim().min(1).max(128).optional(),
    entityType: z.enum(['MEMBERS', 'SEATS', 'BOOKS']).optional(),
    status: z.enum(['VALIDATED', 'COMMITTED', 'ROLLED_BACK', 'FAILED']).optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

const BatchUuidSchema = z.string().uuid();

export interface SuperadminImportActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

/**
 * superadmin-import-migration.service implementation.
 */
@Injectable()
export class SuperadminImportMigrationService {
  constructor(private readonly repository: SuperadminImportMigrationStoreRepository) {}

  private assertRepository(): SuperadminImportMigrationStoreRepository {
    if (!this.repository) {
      throw new SuperadminImportMigrationInternalException(
        'IMPORT.MIGRATION.REPOSITORY_UNAVAILABLE',
        'Import migration repository is not registered.',
      );
    }
    return this.repository;
  }

  private parseBatchId(batchId: string): string {
    const parsed = BatchUuidSchema.safeParse(batchId);
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_BATCH_ID',
        'batchId must be a valid UUID.',
      );
    }
    return parsed.data;
  }

  async list(
    actor: SuperadminImportActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ImportBatchRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsedFilter = ImportBatchFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_FILTER',
        parsedFilter.error.message,
      );
    }
    return this.assertRepository().listAsync(parsedFilter.data);
  }

  async getOverview(actor: SuperadminImportActorContext): Promise<ImportOverviewMetrics> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    return this.assertRepository().getOverviewAsync();
  }

  async listBatches(
    actor: SuperadminImportActorContext,
    rawFilter: unknown = {},
  ): Promise<{ readonly total: number; readonly items: readonly ImportBatchRecord[] }> {
    return this.list(actor, rawFilter);
  }

  async submit(actor: SuperadminImportActorContext, rawInput: unknown): Promise<ImportBatchRecord> {
    assertSuperadminActor(actor, 'superadmin.import.create', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsed = ImportBatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_REQUEST',
        parsed.error.message,
      );
    }
    return this.assertRepository().saveAsync({
      id: randomUUID(),
      libraryId: parsed.data.libraryId,
      entityType: parsed.data.entityType,
      rowCount: parsed.data.rowCount,
      status: 'VALIDATED',
      requestedBy: actor.actorId,
    });
  }

  async validateImport(actor: SuperadminImportActorContext, rawInput: unknown): Promise<ImportBatchRecord> {
    return this.submit(actor, rawInput);
  }

  async commitImport(actor: SuperadminImportActorContext, rawInput: unknown): Promise<ImportBatchRecord> {
    assertSuperadminActor(actor, 'superadmin.import.commit', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsedCommit = ImportBatchCommitSchema.safeParse(rawInput);
    if (!parsedCommit.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_COMMIT_REQUEST',
        parsedCommit.error.message,
      );
    }
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(parsedCommit.data.batchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException(
        'IMPORT.MIGRATION.NOT_FOUND',
        `Import batch ${parsedCommit.data.batchId} was not found.`,
      );
    }
    const committed = await repo.commitAsync(parsedCommit.data.batchId);
    if (!committed) {
      throw new SuperadminImportMigrationConflictException(
        'IMPORT.MIGRATION.CANNOT_COMMIT',
        `Import batch ${parsedCommit.data.batchId} in status ${existing.status} cannot be committed.`,
      );
    }
    return committed;
  }

  async rollbackBatch(actor: SuperadminImportActorContext, rawBatchId: string): Promise<ImportBatchRecord> {
    assertSuperadminActor(actor, 'superadmin.import.rollback', 'IMPORT.MIGRATION.FORBIDDEN');
    const batchId = this.parseBatchId(rawBatchId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(batchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException(
        'IMPORT.MIGRATION.NOT_FOUND',
        `Import batch ${batchId} was not found.`,
      );
    }
    const rolledBack = await repo.rollbackAsync(batchId, actor.actorId);
    if (!rolledBack) {
      throw new SuperadminImportMigrationConflictException(
        'IMPORT.MIGRATION.CANNOT_ROLLBACK',
        `Import batch ${batchId} in status ${existing.status} cannot be rolled back.`,
      );
    }
    return rolledBack;
  }

  async getAllErrorsCsv(actor: SuperadminImportActorContext): Promise<{ readonly csv: string }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const csv = await this.assertRepository().listErrorsCsvAsync();
    return { csv };
  }

  async getBatchErrorsCsv(
    actor: SuperadminImportActorContext,
    rawBatchId: string,
  ): Promise<{ readonly batchId: string; readonly csv: string }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const batchId = this.parseBatchId(rawBatchId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(batchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException(
        'IMPORT.MIGRATION.NOT_FOUND',
        `Import batch ${batchId} was not found.`,
      );
    }
    const csv = await repo.listErrorsCsvAsync(batchId);
    return { batchId, csv };
  }

  async listLibraries(
    actor: SuperadminImportActorContext,
  ): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    return this.assertRepository().listLibrariesAsync();
  }
}
