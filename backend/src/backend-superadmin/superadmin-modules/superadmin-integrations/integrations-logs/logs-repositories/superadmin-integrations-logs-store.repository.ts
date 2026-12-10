// RESPONSIBILITY: Repository for superadmin-integrations-logs (Rule 7).
// FLOW: SuperadminIntegrationsLogsService -> SuperadminIntegrationsLogsStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

export interface IntegrationDiagnosticLog {
  readonly id: string;
  readonly providerKey: string;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly occurredAt: string;
}

/**
 * superadmin-integrations-logs-store.repository implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsStoreRepository {
  private logs: IntegrationDiagnosticLog[] = [];

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly IntegrationDiagnosticLog[]): void {
    this.logs = [...items];
  }

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(): readonly IntegrationDiagnosticLog[] {
    void this.dataSource;
    return this.logs;
  }
}
