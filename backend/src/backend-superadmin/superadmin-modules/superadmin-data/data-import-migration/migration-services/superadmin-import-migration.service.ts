// RESPONSIBILITY: Application service for import-migration: orchestrates SuperadminImportMigrationStoreRepository; owns no SQL (Rule 7).
// FLOW: SuperadminImportMigrationCommandController | SuperadminImportMigrationQueryController -> SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository

import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { validateParsedRows } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-domain/superadmin-import-migration-row-validator.domain.js';
import {
  BATCH_STATUS_FILTER_ENUM, BatchUuidSchema, DUPLICATE_STRATEGY_ENUM, IMPORT_ENTITY_TYPE_ENUM,
  ImportBatchCommitSchema, ImportBatchFilterSchema, ImportBatchSchema, ImportFormatSchema,
  type SuperadminImportActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-dto/superadmin-import-migration.dto.js';
import {
  SuperadminImportMigrationConflictException, SuperadminImportMigrationInternalException,
  SuperadminImportMigrationNotFoundException, SuperadminImportMigrationValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-exceptions/superadmin-import-migration-exceptions.js';
import {
  type ImportBatchRecord, type ImportOverviewMetrics,
  type PreflightValidationResultRecord, SuperadminImportMigrationStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';
import { formatImportZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store-helpers.js';

export {
  BATCH_STATUS_FILTER_ENUM, DUPLICATE_STRATEGY_ENUM, IMPORT_ENTITY_TYPE_ENUM,
  ImportBatchCommitSchema, ImportBatchFilterSchema, ImportBatchSchema, ImportFormatSchema,
  type SuperadminImportActorContext,
};

@Injectable()
export class SuperadminImportMigrationService {
  constructor(private readonly repository: SuperadminImportMigrationStoreRepository) {}

  private assertRepository(): SuperadminImportMigrationStoreRepository {
    if (!this.repository) {
      throw new SuperadminImportMigrationInternalException('IMPORT.MIGRATION.REPOSITORY_UNAVAILABLE', 'Import migration repository is not registered.');
    }
    return this.repository;
  }

  private parseBatchId(batchId: string): string {
    const parsed = BatchUuidSchema.safeParse(batchId);
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_BATCH_ID', 'batchId must be a valid UUID.');
    }
    return parsed.data;
  }

  async list(actor: SuperadminImportActorContext, rawFilter: unknown = {}): Promise<{ readonly total: number; readonly items: readonly ImportBatchRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsedFilter = ImportBatchFilterSchema.safeParse(rawFilter ?? {});
    if (!parsedFilter.success) {
      throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_FILTER', formatImportZodIssues(parsedFilter.error));
    }
    return this.assertRepository().listAsync(parsedFilter.data);
  }

  async getOverview(actor: SuperadminImportActorContext): Promise<ImportOverviewMetrics> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    return this.assertRepository().getOverviewAsync();
  }

  async listBatches(actor: SuperadminImportActorContext, rawFilter: unknown = {}): Promise<{ readonly total: number; readonly items: readonly ImportBatchRecord[] }> {
    return this.list(actor, rawFilter);
  }

  async submit(actor: SuperadminImportActorContext, rawInput: unknown): Promise<PreflightValidationResultRecord> {
    assertSuperadminActor(actor, 'superadmin.import.create', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsed = ImportBatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_REQUEST', formatImportZodIssues(parsed.error));
    }
    const data = parsed.data;
    const libraryId = (data.libraryId ?? data.tenantId)!;
    const branchId = data.branchId;
    const repo = this.assertRepository();
    if (!(await repo.libraryExistsAsync(libraryId))) {
      throw new SuperadminImportMigrationNotFoundException('IMPORT.MIGRATION.LIBRARY_NOT_FOUND', `Target library ${libraryId} was not found or is deleted.`);
    }
    const branchCheck = await repo.branchBelongsToLibraryAsync(branchId, libraryId);
    if (!branchCheck.exists) {
      throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.BRANCH_TENANT_MISMATCH', `Target branch ${branchId} does not belong to library ${libraryId}.`);
    }

    const batchId = randomUUID();
    const batchNumber = `MIG-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${batchId.slice(0, 6).toUpperCase()}`;
    const originalFileName = data.fileName;
    const fileSizeBytes = data.fileSizeBytes;
    const totalRows = data.rows.length;
    const { dbKeys, memberRefMap } = await repo.lookupExistingKeysAsync(data.entityType, libraryId, branchId);
    const { issues, validRows, invalidRows, duplicateRows } = validateParsedRows(
      data.entityType,
      data.rows,
      { dbKeys, memberRefs: data.entityType === 'PAYMENTS' ? new Set(memberRefMap.keys()) : undefined },
    );

    const canProceed = validRows > 0 && invalidRows === 0 && !(data.duplicateStrategy === 'ERROR' && duplicateRows > 0);
    const saved = await repo.saveAsync({
      id: batchId, batchNumber, libraryId, branchId, branchName: branchCheck.name, entityType: data.entityType,
      originalFileName, fileSizeBytes, duplicateStrategy: data.duplicateStrategy,
      rowCount: totalRows, validRows, invalidRows, duplicateRows,
      status: 'VALIDATED', requestedBy: actor.actorId, actorRole: actor.roleId, issues: issues.slice(0, 200),
      rows: data.rows,
    });
    return { ...saved, preflightId: saved.id, fileName: saved.originalFileName, fileSizeBytes: saved.fileSizeBytes, totalRows, validRows, invalidRows, duplicateRows, issues, canProceed };
  }

  async validateImport(actor: SuperadminImportActorContext, rawInput: unknown): Promise<PreflightValidationResultRecord> {
    return this.submit(actor, rawInput);
  }

  async commitImport(actor: SuperadminImportActorContext, rawInput: unknown): Promise<ImportBatchRecord> {
    assertSuperadminActor(actor, 'superadmin.import.commit', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsedCommit = ImportBatchCommitSchema.safeParse(rawInput);
    if (!parsedCommit.success) {
      throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_COMMIT_REQUEST', formatImportZodIssues(parsedCommit.error));
    }
    const targetBatchId = (parsedCommit.data.batchId ?? parsedCommit.data.preflightId)!;
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(targetBatchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException('IMPORT.MIGRATION.NOT_FOUND', `Import batch ${targetBatchId} was not found.`);
    }
    const suppliedTenant = parsedCommit.data.libraryId ?? parsedCommit.data.tenantId;
    if (suppliedTenant && suppliedTenant !== existing.libraryId) {
      throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.TENANT_MISMATCH', `Import batch ${targetBatchId} does not belong to library ${suppliedTenant}.`);
    }
    if (existing.failedRecords > 0) {
      throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.HAS_VALIDATION_ERRORS', `Import batch ${targetBatchId} has ${existing.failedRecords} validation error(s) and cannot be committed.`);
    }
    const strategy = parsedCommit.data.duplicateStrategy ?? existing.duplicateStrategy;
    if (strategy === 'ERROR' && existing.duplicateRecords > 0) {
      throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.DUPLICATE_CONFLICT', `Import batch ${targetBatchId} aborted due to ERROR duplicate strategy (${existing.duplicateRecords} duplicates).`);
    }
    const committed = await repo.commitAsync({
      batchId: targetBatchId, actorId: actor.actorId, actorRole: actor.roleId,
      duplicateStrategy: parsedCommit.data.duplicateStrategy, takeRollbackSnapshot: parsedCommit.data.takeRollbackSnapshot,
    });
    if (!committed) {
      throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.CANNOT_COMMIT', `Import batch ${targetBatchId} in status ${existing.status} cannot be committed.`);
    }
    return committed;
  }

  async rollbackBatch(actor: SuperadminImportActorContext, rawBatchId: string): Promise<ImportBatchRecord> {
    assertSuperadminActor(actor, 'superadmin.import.rollback', 'IMPORT.MIGRATION.FORBIDDEN');
    const batchId = this.parseBatchId(rawBatchId);
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(batchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException('IMPORT.MIGRATION.NOT_FOUND', `Import batch ${batchId} was not found.`);
    }
    const rolledBack = await repo.rollbackAsync(batchId, actor.actorId, actor.roleId, existing.status);
    if (!rolledBack) {
      throw new SuperadminImportMigrationConflictException('IMPORT.MIGRATION.CANNOT_ROLLBACK', `Import batch ${batchId} in status ${existing.status} cannot be rolled back.`);
    }
    return rolledBack;
  }

  async getAllErrorsCsv(actor: SuperadminImportActorContext): Promise<{ readonly csv: string }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    return { csv: await this.assertRepository().listErrorsCsvAsync() };
  }

  async getBatchErrorsCsv(actor: SuperadminImportActorContext, rawBatchId: string): Promise<{ readonly batchId: string; readonly csv: string }> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    const batchId = this.parseBatchId(rawBatchId);
    const repo = this.assertRepository();
    if (!(await repo.findByIdAsync(batchId))) {
      throw new SuperadminImportMigrationNotFoundException('IMPORT.MIGRATION.NOT_FOUND', `Import batch ${batchId} was not found.`);
    }
    return { batchId, csv: await repo.listErrorsCsvAsync(batchId) };
  }

  async listLibraries(actor: SuperadminImportActorContext): Promise<ReadonlyArray<{ id: string; name: string; code: string; status: string }>> {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    return this.assertRepository().listLibrariesAsync();
  }

  async listBranches(actor: SuperadminImportActorContext, libraryId?: string) {
    assertSuperadminActor(actor, 'superadmin.import.view', 'IMPORT.MIGRATION.FORBIDDEN');
    if (libraryId) {
      const parsed = BatchUuidSchema.safeParse(libraryId);
      if (!parsed.success) throw new SuperadminImportMigrationValidationException('IMPORT.MIGRATION.INVALID_LIBRARY_ID', 'libraryId must be a valid UUID.');
      return this.assertRepository().listBranchesAsync(parsed.data);
    }
    return this.assertRepository().listBranchesAsync();
  }
}
