// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-integrations-logs (Rule 7).
// FLOW: SuperadminIntegrationsLogsService -> SuperadminIntegrationsLogsStoreRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminIntegrationsLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-exceptions/superadmin-integrations-logs-exceptions.js';

export interface IntegrationDiagnosticLog {
  readonly id: string;
  readonly providerKey: string;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly occurredAt: string;
}

export interface IntegrationLogFilter {
  readonly providerKey?: string;
  readonly statusCode?: number;
  readonly page?: number;
  readonly limit?: number;
}

interface IntegrationLogRow {
  readonly id: string;
  readonly provider_key: string;
  readonly status_code: number | string;
  readonly latency_ms: number | string;
  readonly occurred_at: Date | string;
}

/**
 * superadmin-integrations-logs-store.repository implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsStoreRepository {
  private logs: IntegrationDiagnosticLog[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminIntegrationsLogsInternalException(
      'INTEGRATIONS.LOGS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for integration logs.',
    );
  }

  private mapRow(row: IntegrationLogRow): IntegrationDiagnosticLog {
    return {
      id: String(row.id),
      providerKey: String(row.provider_key),
      statusCode: Number(row.status_code),
      latencyMs: Number(row.latency_ms),
      occurredAt: row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
    };
  }

  /**
   * @description Seeds diagnostic logs strictly for offline unit test harnesses.
   */
  seed(items: readonly IntegrationDiagnosticLog[]): void {
    this.logs = [...items];
    this.seeded = true;
  }

  async listAsync(
    filter: IntegrationLogFilter = {},
  ): Promise<{ readonly items: readonly IntegrationDiagnosticLog[]; readonly total: number }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.providerKey) {
          params.push(filter.providerKey);
          conditions.push(`provider_key = $${params.length}`);
        }
        if (filter.statusCode !== undefined) {
          params.push(filter.statusCode);
          conditions.push(`status_code = $${params.length}`);
        }

        const whereClause = `WHERE ${conditions.join(' AND ')}`;
        const countRows = (await ds.query(
          `SELECT COUNT(*)::bigint AS total FROM public.superadmin_integrations_logs_records ${whereClause}`,
          params,
        )) as ReadonlyArray<{ total: string | number }>;
        const total = Number(countRows[0]?.total ?? 0);

        const rows = (await ds.query(
          `SELECT id, provider_key, status_code, latency_ms, occurred_at
           FROM public.superadmin_integrations_logs_records
           ${whereClause}
           ORDER BY occurred_at DESC
           LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, limit, offset],
        )) as IntegrationLogRow[];

        return { items: rows.map((row) => this.mapRow(row)), total };
      } catch (error) {
        if (error instanceof SuperadminIntegrationsLogsInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationsLogsInternalException(
          'INTEGRATIONS.LOGS.QUERY_FAILED',
          'Failed to query integration diagnostic logs from PostgreSQL.',
        );
      }
    }

    const filtered = this.logs.filter((item) => {
      if (filter.providerKey && item.providerKey !== filter.providerKey) return false;
      if (filter.statusCode !== undefined && item.statusCode !== filter.statusCode) return false;
      return true;
    });
    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
    };
  }

  async findByIdAsync(logId: string): Promise<IntegrationDiagnosticLog | null> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT id, provider_key, status_code, latency_ms, occurred_at
           FROM public.superadmin_integrations_logs_records
           WHERE deleted_at IS NULL AND id = $1
           LIMIT 1`,
          [logId],
        )) as IntegrationLogRow[];
        const row = rows[0];
        return row ? this.mapRow(row) : null;
      } catch (error) {
        if (error instanceof SuperadminIntegrationsLogsInternalException) {
          throw error;
        }
        throw new SuperadminIntegrationsLogsInternalException(
          'INTEGRATIONS.LOGS.QUERY_FAILED',
          'Failed to load integration diagnostic log from PostgreSQL.',
        );
      }
    }
    return this.logs.find((item) => item.id === logId) ?? null;
  }
}
