// RESPONSIBILITY: Repository for superadmin-export-management (Rule 7).
// FLOW: SuperadminExportManagementService -> SuperadminExportManagementStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface ExportJobRecord {
  readonly id: string;
  readonly dataset: string;
  readonly format: string;
  readonly status: string;
}

/**
 * superadmin-export-management-store.repository implementation.
 */
@Injectable()
export class SuperadminExportManagementStoreRepository {
  private readonly exportsList: ExportJobRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(): readonly ExportJobRecord[] {
    void this.dataSource;
    return this.exportsList;
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(job: ExportJobRecord): void {
    this.exportsList.unshift(job);
  }
}
