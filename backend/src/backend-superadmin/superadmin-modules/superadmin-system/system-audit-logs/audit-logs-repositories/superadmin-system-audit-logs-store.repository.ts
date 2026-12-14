// RESPONSIBILITY: Repository for superadmin-system-audit-logs (Rule 7).
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository -> PostgreSQL (public.audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SystemAuditLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-exceptions/superadmin-system-audit-logs-exceptions.js';

export interface SystemAuditLogRecord {
  readonly id: string;
  readonly actorId: string;
  readonly action: string;
  readonly occurredAt: string;
  readonly outcome?: string;
  readonly resourceType?: string | null;
  readonly resourceId?: string | null;
  readonly libraryId?: string | null;
  readonly detail?: string | null;
}

export interface SystemAuditLogQueryFilter {
  readonly action?: string;
  readonly actorId?: string;
  readonly libraryId?: string;
  readonly search?: string;
  readonly page?: number;
  readonly limit?: number;
}

export interface SystemAuditLogPaginatedResult {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly items: readonly SystemAuditLogRecord[];
}

/**
 * superadmin-system-audit-logs-store.repository implementation.
 */
@Injectable()
export class SuperadminSystemAuditLogsStoreRepository {
  private logs: SystemAuditLogRecord[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /**
   * @description Seeds deterministic in-memory audit log records for isolated unit tests.
   */
  seed(items: readonly SystemAuditLogRecord[]): void {
    this.logs = [...items];
    this.seeded = true;
  }

  /**
   * @description Lists audit log records from PostgreSQL (or seeded test state).
   */
  async list(filter: SystemAuditLogQueryFilter = {}): Promise<readonly SystemAuditLogRecord[]> {
    const result = await this.listPaginated(filter);
    return result.items;
  }

  /**
   * @description Lists filtered and paginated audit log records from PostgreSQL (or seeded test state).
   */
  async listPaginated(filter: SystemAuditLogQueryFilter = {}): Promise<SystemAuditLogPaginatedResult> {
    const page = Math.max(1, Number.isFinite(filter.page) ? Number(filter.page) : 1);
    const limit = Math.min(200, Math.max(1, Number.isFinite(filter.limit) ? Number(filter.limit) : 100));

    if (!this.dataSource?.isInitialized) {
      if (this.seeded) {
        return this.filterSeededLogs(filter, page, limit);
      }
      throw new SystemAuditLogsInternalException(
        'SYSTEM_AUDIT_LOGS_DATASOURCE_UNAVAILABLE',
        'System audit logs data source is not initialized',
      );
    }

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filter.action?.trim()) {
      params.push(filter.action.trim());
      conditions.push(`operation = $${params.length}`);
    }
    if (filter.actorId?.trim()) {
      params.push(filter.actorId.trim());
      conditions.push(`COALESCE(actor_id::text, 'system') = $${params.length}`);
    }
    if (filter.libraryId?.trim()) {
      params.push(filter.libraryId.trim());
      conditions.push(`library_id::text = $${params.length}`);
    }
    if (filter.search?.trim()) {
      params.push(`%${filter.search.trim()}%`);
      const idx = params.length;
      conditions.push(
        `(operation ILIKE $${idx} OR COALESCE(actor_id::text, 'system') ILIKE $${idx} OR COALESCE(resource_type, '') ILIKE $${idx} OR COALESCE(resource_id, '') ILIKE $${idx} OR COALESCE(detail, '') ILIKE $${idx})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    try {
      const countRows = (await this.dataSource.query(
        `SELECT COUNT(*)::int AS total FROM public.audit_logs ${whereClause}`,
        params,
      )) as Array<{ total?: number | string }>;
      const total = Number(countRows[0]?.total ?? 0);

      const dataParams = [...params, limit, offset];
      const rows = (await this.dataSource.query(
        `SELECT id::text AS id,
                COALESCE(actor_id::text, 'system') AS "actorId",
                operation AS action,
                occurred_at::text AS "occurredAt",
                outcome,
                resource_type AS "resourceType",
                resource_id AS "resourceId",
                library_id::text AS "libraryId",
                detail
         FROM public.audit_logs
         ${whereClause}
         ORDER BY occurred_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as SystemAuditLogRecord[];

      return { total, page, limit, items: rows };
    } catch (error) {
      throw new SystemAuditLogsInternalException(
        'SYSTEM_AUDIT_LOGS_QUERY_FAILED',
        `Failed to query system audit logs: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }

  private filterSeededLogs(
    filter: SystemAuditLogQueryFilter,
    page: number,
    limit: number,
  ): SystemAuditLogPaginatedResult {
    const actionFilter = filter.action?.trim();
    const actorFilter = filter.actorId?.trim();
    const libraryFilter = filter.libraryId?.trim();
    const searchFilter = filter.search?.trim().toLowerCase();

    const filtered = this.logs.filter((row) => {
      if (actionFilter && row.action !== actionFilter) return false;
      if (actorFilter && row.actorId !== actorFilter) return false;
      if (libraryFilter && row.libraryId !== libraryFilter) return false;
      if (searchFilter) {
        const haystack = [row.action, row.actorId, row.resourceType ?? '', row.resourceId ?? '', row.detail ?? '']
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(searchFilter)) return false;
      }
      return true;
    });

    const offset = (page - 1) * limit;
    return {
      total: filtered.length,
      page,
      limit,
      items: filtered.slice(offset, offset + limit),
    };
  }
}
