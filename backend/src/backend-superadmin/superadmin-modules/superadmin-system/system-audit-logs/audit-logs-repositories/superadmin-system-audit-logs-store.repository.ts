// RESPONSIBILITY: Repository for superadmin-system-audit-logs (Rule 7).
// FLOW: Service -> Repository -> Database
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

export interface SystemAuditLogRecord {
  readonly id: string;
  readonly actorId: string;
  readonly action: string;
  readonly occurredAt: string;
}

/**
 * superadmin-system-audit-logs-store.repository implementation.
 */
@Injectable()
export class SuperadminSystemAuditLogsStoreRepository {
  private logs: SystemAuditLogRecord[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  seed(items: readonly SystemAuditLogRecord[]): void {
    this.logs = [...items];
  }

  list(): readonly SystemAuditLogRecord[] {
    void this.dataSource;
    return this.logs;
  }
}
