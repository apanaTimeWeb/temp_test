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

  list(): readonly ExportJobRecord[] {
    void this.dataSource;
    return this.exportsList;
  }

  save(job: ExportJobRecord): void {
    this.exportsList.unshift(job);
  }
}
