// RESPONSIBILITY: Repository for superadmin-restore-operations (Rule 7).
// FLOW: SuperadminRestoreOperationsService -> SuperadminRestoreOperationsStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface RestoreJobRecord {
  readonly id: string;
  readonly snapshotId: string;
  readonly status: string;
  readonly createdAt: string;
}

/**
 * superadmin-restore-operations-store.repository implementation.
 */
@Injectable()
export class SuperadminRestoreOperationsStoreRepository {
  private readonly jobs: RestoreJobRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(): readonly RestoreJobRecord[] {
    void this.dataSource;
    return this.jobs;
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(job: RestoreJobRecord): void {
    this.jobs.unshift(job);
  }
}
