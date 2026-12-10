// RESPONSIBILITY: Repository for superadmin-system-audit-logs (Rule 7).
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository -> PostgreSQL (audit_logs)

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

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly SystemAuditLogRecord[]): void {
    this.logs = [...items];
  }

  /**
   * @description Executes list operation.
   * @returns Promise resolving to the operation result.
   */
  async list(): Promise<readonly SystemAuditLogRecord[]> {
    if (!this.dataSource?.isInitialized) {
      return this.logs;
    }
    try {
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id,
                COALESCE(actor_id::text, 'system') AS "actorId",
                operation AS action,
                occurred_at::text AS "occurredAt"
         FROM public.audit_logs
         ORDER BY occurred_at DESC
         LIMIT 100`,
      )) as SystemAuditLogRecord[];
      return rows;
    } catch {
      return this.logs;
    }
  }
}
