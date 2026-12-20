// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-integrations-logs (Rule 7).
// FLOW: SuperadminIntegrationsLogsService -> SuperadminIntegrationsLogsStoreRepository -> PostgreSQL

import { BadRequestException, ConflictException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import { extractPgCode } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

import { SuperadminIntegrationsLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-exceptions/superadmin-integrations-logs-exceptions.js';

export interface IntegrationDiagnosticLog {
  readonly id: string;
  readonly providerKey: string;
  readonly statusCode: number;
  readonly latencyMs: number;
  readonly occurredAt: string;
  readonly category?: string;
  readonly direction?: string;
  readonly method?: string;
  readonly endpoint?: string;
  readonly requestId?: string;
  readonly requestPayload?: unknown;
  readonly responsePayload?: unknown;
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
  readonly category?: string | null;
  readonly direction?: string | null;
  readonly method?: string | null;
  readonly endpoint?: string | null;
  readonly request_id?: string | null;
  readonly request_payload?: unknown;
  readonly response_payload?: unknown;
}

/**
 * superadmin-integrations-logs-store.repository implementation.
 */
@Injectable()
export class SuperadminIntegrationsLogsStoreRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDataSource(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminIntegrationsLogsInternalException(
        'INTEGRATIONS.LOGS.DATASOURCE_UNAVAILABLE',
        'Authoritative PostgreSQL DataSource is not initialized for integration logs.',
      );
    }
    return this.dataSource;
  }

  private mapRow(row: IntegrationLogRow): IntegrationDiagnosticLog {
    return {
      id: String(row.id),
      providerKey: String(row.provider_key),
      statusCode: Number(row.status_code),
      latencyMs: Number(row.latency_ms),
      occurredAt: row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
      ...(row.category ? { category: String(row.category) } : {}),
      ...(row.direction ? { direction: String(row.direction) } : {}),
      ...(row.method ? { method: String(row.method) } : {}),
      ...(row.endpoint ? { endpoint: String(row.endpoint) } : {}),
      ...(row.request_id ? { requestId: String(row.request_id) } : {}),
      ...(row.request_payload !== undefined && row.request_payload !== null
        ? {
            requestPayload:
              typeof row.request_payload === 'string' ? row.request_payload : JSON.stringify(row.request_payload),
          }
        : {}),
      ...(row.response_payload !== undefined && row.response_payload !== null
        ? {
            responsePayload:
              typeof row.response_payload === 'string' ? row.response_payload : JSON.stringify(row.response_payload),
          }
        : {}),
    };
  }

  async listAsync(
    filter: IntegrationLogFilter = {},
  ): Promise<{ readonly items: readonly IntegrationDiagnosticLog[]; readonly total: number }> {
    const ds = this.assertDataSource();
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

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
        `SELECT id, provider_key, status_code, latency_ms, occurred_at,
                category, direction, method, endpoint, request_id, request_payload, response_payload
         FROM public.superadmin_integrations_logs_records
         ${whereClause}
         ORDER BY occurred_at DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset],
      )) as IntegrationLogRow[];

      return { items: rows.map((row) => this.mapRow(row)), total };
    } catch (error) {
      if (error instanceof SuperadminIntegrationsLogsInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.LOGS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.LOGS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationsLogsInternalException(
        'INTEGRATIONS.LOGS.QUERY_FAILED',
        'Failed to query integration diagnostic logs from PostgreSQL.',
      );
    }
  }

  async findByIdAsync(logId: string): Promise<IntegrationDiagnosticLog | null> {
    const ds = this.assertDataSource();
    try {
      const rows = (await ds.query(
        `SELECT id, provider_key, status_code, latency_ms, occurred_at,
                category, direction, method, endpoint, request_id, request_payload, response_payload
         FROM public.superadmin_integrations_logs_records
         WHERE deleted_at IS NULL AND id = $1
         LIMIT 1`,
        [logId],
      )) as IntegrationLogRow[];
      const row = rows[0];
      return row ? this.mapRow(row) : null;
    } catch (error) {
      if (error instanceof SuperadminIntegrationsLogsInternalException || error instanceof ConflictException || error instanceof BadRequestException) throw error;
      const pgCode = extractPgCode(error);
      if (pgCode === '23505') throw new ConflictException({ errorCode: 'INTEGRATIONS.LOGS.DUPLICATE_KEY', message: 'Duplicate record conflict.' });
      if (pgCode === '22P02') throw new BadRequestException({ errorCode: 'INTEGRATIONS.LOGS.INVALID_INPUT_SYNTAX', message: 'Invalid input syntax.' });
      throw new SuperadminIntegrationsLogsInternalException(
        'INTEGRATIONS.LOGS.QUERY_FAILED',
        'Failed to load integration diagnostic log from PostgreSQL.',
      );
    }
  }
}
