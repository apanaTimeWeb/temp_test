// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin usage analytics reports.
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository -> PostgreSQL (audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

@Injectable()
export class SuperadminAnalyticsUsageReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Queries 30-day audit event volume and database storage bytes.
   * @returns Object containing totalApiCalls30d and databaseBytes.
   */
  async getUsageMetrics(): Promise<{ totalApiCalls30d: number; databaseBytes: number }> {
    if (!this.dataSource?.isInitialized) return { totalApiCalls30d: 0, databaseBytes: 0 };
    try {
      const [audit] = (await this.dataSource.query(
        `SELECT count(*)::int AS cnt FROM public.audit_logs WHERE occurred_at >= NOW() - INTERVAL '30 days'`,
      )) as Array<{ cnt?: number }>;
      const [dbSize] = (await this.dataSource.query(
        `SELECT pg_database_size(current_database())::bigint AS bytes`,
      )) as Array<{ bytes?: string }>;
      return {
        totalApiCalls30d: Number(audit?.cnt ?? 0),
        databaseBytes: Number(dbSize?.bytes ?? 0),
      };
    } catch {
      return { totalApiCalls30d: 0, databaseBytes: 0 };
    }
  }
}
