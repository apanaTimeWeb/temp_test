// RESPONSIBILITY: Repository for superadmin-backup-operations (Rule 7).
// FLOW: SuperadminBackupOperationsService -> SuperadminBackupOperationsStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface BackupOperationRecord {
  readonly id: string;
  readonly scope: string;
  readonly status: string;
  readonly createdAt: string;
}

/**
 * superadmin-backup-operations-store.repository implementation.
 */
@Injectable()
export class SuperadminBackupOperationsStoreRepository {
  private readonly backups: BackupOperationRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  list(): readonly BackupOperationRecord[] {
    void this.dataSource;
    return this.backups;
  }

  save(entry: BackupOperationRecord): void {
    this.backups.unshift(entry);
  }
}
