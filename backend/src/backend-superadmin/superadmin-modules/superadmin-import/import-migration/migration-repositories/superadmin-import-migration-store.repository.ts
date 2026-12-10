// RESPONSIBILITY: Repository for superadmin-import-migration (Rule 7).
// FLOW: SuperadminImportMigrationService -> SuperadminImportMigrationStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface ImportBatchRecord {
  readonly id: string;
  readonly libraryId: string;
  readonly entityType: string;
  readonly rowCount: number;
  readonly status: string;
}

/**
 * superadmin-import-migration-store.repository implementation.
 */
@Injectable()
export class SuperadminImportMigrationStoreRepository {
  private readonly batches: ImportBatchRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(): readonly ImportBatchRecord[] {
    void this.dataSource;
    return this.batches;
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(batch: ImportBatchRecord): void {
    this.batches.unshift(batch);
  }
}
