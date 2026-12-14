// RESPONSIBILITY: Owner-local conditional import batch metadata reader; no execution authority.
// FLOW: services -> SuperadminImportMigrationTenantBatchReadRepository -> PostgreSQL (superadmin_import_batches)

import { InternalServerErrorException } from '@nestjs/common';

export interface ImportBatchQuerySource { query(sql: string, parameters?: unknown[]): Promise<unknown>; }
/** Proposed internal authorization port; not a verified host RBAC binding. */
export interface ImportBatchReadAuthority {
  authorize(libraryId: string, batchId: string): Promise<unknown>;
}
export interface ImportBatchMetadata {
  readonly id: string;
  readonly libraryId: string;
  readonly status: string;
  readonly totalRecords: number;
  readonly importedRecords: number;
  readonly failedRecords: number;
  readonly duplicateRecords: number;
}
const uuid = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
const statuses = ['VALIDATING', 'VALIDATED', 'COMMITTING', 'COMPLETED', 'FAILED', 'ROLLED_BACK'] as const;
const count = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 2147483647;
function field(row: unknown, key: string, error: string): unknown {
  if (!row || typeof row !== 'object' || Array.isArray(row)) throw new InternalServerErrorException(error);
  const d = Object.getOwnPropertyDescriptor(row, key);
  if (!d || !('value' in d)) throw new InternalServerErrorException(error);
  return d.value;
}
const sql = `SELECT id::text AS id, library_id::text AS library_id, status,
 total_records, imported_records, failed_records, duplicate_records
 FROM public.superadmin_import_batches
 WHERE id = $1::uuid AND library_id = $2::uuid AND current_database() = $3
 AND deleted_at IS NULL LIMIT 2`;
/** Conditional adapter. Never register until the host verifies database identity and RBAC. */
export class SuperadminImportMigrationTenantBatchReadRepository {
  private constructor(private readonly source: ImportBatchQuerySource, private readonly database: string, private readonly authority: ImportBatchReadAuthority) {}
  static async bind(source: ImportBatchQuerySource, database: string, authority: ImportBatchReadAuthority): Promise<SuperadminImportMigrationTenantBatchReadRepository> {
    if (typeof database !== 'string' || !/^[a-z][a-z0-9_]{0,62}$/.test(database)) throw new InternalServerErrorException('IMPORT_MASTER_DATABASE_INVALID');
    const rows = await source.query('SELECT current_database() AS name');
    if (!Array.isArray(rows) || rows.length !== 1 || field(rows[0], 'name', 'IMPORT_MASTER_DATABASE_MISMATCH') !== database) throw new InternalServerErrorException('IMPORT_MASTER_DATABASE_MISMATCH');
    return new SuperadminImportMigrationTenantBatchReadRepository(source, database, authority);
  }
  /**
   * @description Executes read operation.
   * @returns Promise resolving to the operation result.
   */
  async read(libraryId: string, batchId: string): Promise<ImportBatchMetadata | null> {
    if (!uuid(libraryId) || !uuid(batchId)) throw new InternalServerErrorException('IMPORT_SCOPE_INVALID');
    const grant = await this.authority.authorize(libraryId, batchId);
    const forbidden = 'IMPORT_READ_FORBIDDEN';
    if (!uuid(field(grant, 'actorId', forbidden)) || field(grant, 'libraryId', forbidden) !== libraryId || field(grant, 'batchId', forbidden) !== batchId) throw new InternalServerErrorException(forbidden);
    const rows = await this.source.query(sql, [batchId, libraryId, this.database]);
    if (!Array.isArray(rows) || rows.length > 1) throw new InternalServerErrorException('IMPORT_ROW_AMBIGUOUS');
    if (!rows.length) return null;
    const row = rows[0], error = 'IMPORT_ROW_INVALID';
    const id = field(row, 'id', error), tenant = field(row, 'library_id', error);
    const status = field(row, 'status', error), total = field(row, 'total_records', error);
    const imported = field(row, 'imported_records', error), failed = field(row, 'failed_records', error), duplicate = field(row, 'duplicate_records', error);
    if (id !== batchId || tenant !== libraryId || typeof status !== 'string' || !statuses.some(s => s === status) || !count(total) || !count(imported) || !count(failed) || !count(duplicate) || imported > total || failed > total || duplicate > total) throw new InternalServerErrorException(error);
    return Object.freeze({ id, libraryId, status, totalRecords: total, importedRecords: imported, failedRecords: failed, duplicateRecords: duplicate });
  }
}
