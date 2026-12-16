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
  ImportValidationIssueRecord,
  PreflightValidationResultRecord,
  SuperadminImportMigrationStoreRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-repositories/superadmin-import-migration-store.repository.js';

export const IMPORT_ENTITY_TYPE_ENUM = z.enum([
  'SEATS_LOCKERS_INVENTORY',
  'PATRONS',
  'CIRCULATION_HISTORY',
  'FINES_FEES',
  'MEMBERS',
  'SEATS',
  'BOOKS',
]);

export const DUPLICATE_STRATEGY_ENUM = z.enum(['SKIP', 'OVERWRITE', 'ERROR']);

export const BATCH_STATUS_FILTER_ENUM = z.enum([
  'VALIDATING',
  'VALIDATED',
  'COMMITTING',
  'COMPLETED',
  'COMMITTED',
  'FAILED',
  'ROLLED_BACK',
]);

export const ImportBatchSchema = z
  .object({
    libraryId: z.string().trim().min(1).max(128).optional(),
    tenantId: z.string().trim().min(1).max(128).optional(),
    entityType: IMPORT_ENTITY_TYPE_ENUM,
    duplicateStrategy: DUPLICATE_STRATEGY_ENUM.optional().default('SKIP'),
    fileName: z.string().trim().min(1).max(512).optional(),
    fileSizeBytes: z.coerce.number().int().min(1).max(524288000).optional(),
    rowCount: z.coerce.number().int().min(1).max(100000).optional(),
    rows: z.array(z.record(z.string(), z.unknown())).max(10000).optional(),
  })
  .strict()
  .refine((val) => Boolean(val.libraryId || val.tenantId), {
    message: 'libraryId or tenantId is required',
  });

export const ImportBatchCommitSchema = z
  .object({
    batchId: z.string().uuid().optional(),
    preflightId: z.string().uuid().optional(),
    tenantId: z.string().trim().min(1).max(128).optional(),
    libraryId: z.string().trim().min(1).max(128).optional(),
    entityType: IMPORT_ENTITY_TYPE_ENUM.optional(),
    duplicateStrategy: DUPLICATE_STRATEGY_ENUM.optional(),
    takeRollbackSnapshot: z.boolean().optional().default(true),
  })
  .strict()
  .refine((val) => Boolean(val.batchId || val.preflightId), {
    message: 'batchId or preflightId is required',
  });

export const ImportBatchFilterSchema = z
  .object({
    libraryId: z.string().trim().min(1).max(128).optional(),
    entityType: IMPORT_ENTITY_TYPE_ENUM.optional(),
    status: BATCH_STATUS_FILTER_ENUM.optional(),
    page: z.coerce.number().int().min(1).max(1000).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

const BatchUuidSchema = z.string().uuid();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface SuperadminImportActorContext {
  readonly actorId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
}

function validateParsedRows(
  entityType: string,
  rows: readonly Record<string, unknown>[],
): {
  readonly issues: readonly ImportValidationIssueRecord[];
  readonly validRows: number;
  readonly invalidRows: number;
  readonly duplicateRows: number;
} {
  const issues: ImportValidationIssueRecord[] = [];
  const seenIdentifiers = new Set<string>();
  let invalidRows = 0;
  let duplicateRows = 0;

  rows.forEach((row, index) => {
    const rowNumber = index + 1;
    let rowHasError = false;

    const emailVal = String(row.email ?? row.Email ?? '').trim();
    const codeVal = String(
      row.membership_code ?? row.member_code ?? row.patron_code ?? row.seat_code ?? row.code ?? row.id ?? '',
    ).trim();
    const nameVal = String(row.name ?? row.full_name ?? row.patron_name ?? row.label ?? '').trim();
    const amountVal = row.amount ?? row.fine_amount ?? row.fee_amount;

    if ((entityType === 'PATRONS' || entityType === 'MEMBERS') && !nameVal && !emailVal && !codeVal) {
      rowHasError = true;
      issues.push({
        rowNumber,
        field: 'record',
        message: 'Patron row is missing identifying fields (name, email, or membership_code)',
        severity: 'ERROR',
        errorCode: 'MISSING_PATRON_FIELDS',
      });
    }

    if (emailVal && !EMAIL_REGEX.test(emailVal)) {
      rowHasError = true;
      issues.push({
        rowNumber,
        field: 'email',
        message: `Invalid email format: ${emailVal}`,
        severity: 'ERROR',
        errorCode: 'INVALID_EMAIL',
      });
    }

    if (entityType === 'SEATS_LOCKERS_INVENTORY' || entityType === 'SEATS') {
      if (!codeVal && !nameVal) {
        rowHasError = true;
        issues.push({
          rowNumber,
          field: 'seat_code',
          message: 'Seat or locker row requires a seat_code / code / label identifier',
          severity: 'ERROR',
          errorCode: 'MISSING_SEAT_CODE',
        });
      }
    }

    if (entityType === 'FINES_FEES' && amountVal !== undefined && amountVal !== null && String(amountVal).trim() !== '') {
      const numeric = Number(amountVal);
      if (Number.isNaN(numeric) || numeric < 0) {
        rowHasError = true;
        issues.push({
          rowNumber,
          field: 'amount',
          message: `Fine amount must be a non-negative number (received "${String(amountVal)}")`,
          severity: 'ERROR',
          errorCode: 'INVALID_AMOUNT',
        });
      }
    }

    const dedupeKey = (codeVal || emailVal).toLowerCase();
    if (dedupeKey) {
      if (seenIdentifiers.has(dedupeKey)) {
        duplicateRows += 1;
        issues.push({
          rowNumber,
          field: codeVal ? 'identifier' : 'email',
          message: `Duplicate identifier "${codeVal || emailVal}" detected inside migration file`,
          severity: 'DUPLICATE',
          errorCode: 'DUPLICATE_ROW',
          duplicateIdentifier: codeVal || emailVal,
        });
      } else {
        seenIdentifiers.add(dedupeKey);
      }
    }

    if (rowHasError) {
      invalidRows += 1;
    }
  });

  const validRows = Math.max(0, rows.length - invalidRows - duplicateRows);
  return { issues, validRows, invalidRows, duplicateRows };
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

  async submit(actor: SuperadminImportActorContext, rawInput: unknown): Promise<PreflightValidationResultRecord> {
    assertSuperadminActor(actor, 'superadmin.import.create', 'IMPORT.MIGRATION.FORBIDDEN');
    const parsed = ImportBatchSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminImportMigrationValidationException(
        'IMPORT.MIGRATION.INVALID_REQUEST',
        parsed.error.message,
      );
    }

    const data = parsed.data;
    const libraryId = (data.libraryId ?? data.tenantId)!;
    const batchId = randomUUID();
    const dateSlug = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const batchNumber = `MIG-${dateSlug}-${batchId.slice(0, 6).toUpperCase()}`;
    const originalFileName = data.fileName ?? `${data.entityType.toLowerCase()}_import.csv`;
    const fileSizeBytes = data.fileSizeBytes ?? Math.max(128, (data.rowCount ?? 1) * 64);

    let totalRows: number;
    let validRows: number;
    let invalidRows: number;
    let duplicateRows: number;
    let issues: readonly ImportValidationIssueRecord[];

    if (Array.isArray(data.rows) && data.rows.length > 0) {
      totalRows = data.rows.length;
      const evaluated = validateParsedRows(data.entityType, data.rows);
      issues = evaluated.issues;
      validRows = evaluated.validRows;
      invalidRows = evaluated.invalidRows;
      duplicateRows = evaluated.duplicateRows;
    } else {
      totalRows = data.rowCount ?? Math.max(1, Math.round(fileSizeBytes / 256));
      validRows = totalRows;
      invalidRows = 0;
      duplicateRows = 0;
      issues = [];
    }

    const canProceed =
      validRows > 0 &&
      invalidRows === 0 &&
      !(data.duplicateStrategy === 'ERROR' && duplicateRows > 0);

    const saved = await this.assertRepository().saveAsync({
      id: batchId,
      batchNumber,
      libraryId,
      entityType: data.entityType,
      originalFileName,
      fileSizeBytes,
      duplicateStrategy: data.duplicateStrategy,
      rowCount: totalRows,
      validRows,
      invalidRows,
      duplicateRows,
      status: 'VALIDATED',
      requestedBy: actor.actorId,
      actorRole: actor.roleId,
      issues: issues.slice(0, 200),
    });

    return {
      ...saved,
      preflightId: saved.id,
      fileName: saved.originalFileName,
      fileSizeBytes: saved.fileSizeBytes,
      totalRows,
      validRows,
      invalidRows,
      duplicateRows,
      issues,
      canProceed,
    };
  }

  async validateImport(actor: SuperadminImportActorContext, rawInput: unknown): Promise<PreflightValidationResultRecord> {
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

    const targetBatchId = (parsedCommit.data.batchId ?? parsedCommit.data.preflightId)!;
    const repo = this.assertRepository();
    const existing = await repo.findByIdAsync(targetBatchId);
    if (!existing) {
      throw new SuperadminImportMigrationNotFoundException(
        'IMPORT.MIGRATION.NOT_FOUND',
        `Import batch ${targetBatchId} was not found.`,
      );
    }

    const strategy = parsedCommit.data.duplicateStrategy ?? existing.duplicateStrategy;
    if (strategy === 'ERROR' && existing.duplicateRecords > 0) {
      throw new SuperadminImportMigrationConflictException(
        'IMPORT.MIGRATION.DUPLICATE_CONFLICT',
        `Import batch ${targetBatchId} aborted due to ERROR duplicate strategy (${existing.duplicateRecords} duplicates).`,
      );
    }

    const committed = await repo.commitAsync({
      batchId: targetBatchId,
      actorId: actor.actorId,
      actorRole: actor.roleId,
      duplicateStrategy: parsedCommit.data.duplicateStrategy,
      takeRollbackSnapshot: parsedCommit.data.takeRollbackSnapshot,
    });
    if (!committed) {
      throw new SuperadminImportMigrationConflictException(
        'IMPORT.MIGRATION.CANNOT_COMMIT',
        `Import batch ${targetBatchId} in status ${existing.status} cannot be committed.`,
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
    const rolledBack = await repo.rollbackAsync(batchId, actor.actorId, actor.roleId);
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
