// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin usage analytics reports.
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository -> PostgreSQL (public.audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';

export interface UsageMetricsFilter {
  startDate?: string;
  endDate?: string;
}

export interface UsageMetricsRawResult {
  totalApiCalls30d: number;
  databaseBytes: number;
}

/**
 * Read repository for superadmin usage analytics (audit event volume and PostgreSQL storage).
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * Queries audit event volume (append-only public.audit_logs) and current database size in bytes.
   * Fails closed with SuperadminAnalyticsUsageReportsInternalException if DataSource is unavailable or queries fail.
   */
  async getUsageMetrics(filter?: UsageMetricsFilter): Promise<UsageMetricsRawResult> {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        'PostgreSQL DataSource is not initialized for usage analytics',
      );
    }

    const params: string[] = [];
    const conditions: string[] = [];

    if (filter?.startDate) {
      params.push(filter.startDate);
      conditions.push(`occurred_at >= $${params.length}::timestamptz`);
    }
    if (filter?.endDate) {
      params.push(filter.endDate);
      conditions.push(`occurred_at <= $${params.length}::timestamptz`);
    }

    const whereClause =
      conditions.length > 0
        ? `WHERE ${conditions.join(' AND ')}`
        : `WHERE occurred_at >= NOW() - INTERVAL '30 days'`;

    try {
      const [audit] = (await this.dataSource.query(
        `SELECT count(*)::int AS cnt FROM public.audit_logs ${whereClause}`,
        params,
      )) as Array<{ cnt?: number }>;

      const [dbSize] = (await this.dataSource.query(
        `SELECT pg_database_size(current_database())::bigint AS bytes`,
      )) as Array<{ bytes?: string | number }>;

      return {
        totalApiCalls30d: Number(audit?.cnt ?? 0),
        databaseBytes: Number(dbSize?.bytes ?? 0),
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminAnalyticsUsageReportsInternalException) {
        throw error;
      }
      throw new SuperadminAnalyticsUsageReportsInternalException(
        'Failed to query PostgreSQL usage analytics metrics',
      );
    }
  }
}
