// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-system-audit-logs.
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository -> PostgreSQL (public.audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SystemAuditLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-exceptions/superadmin-system-audit-logs-exceptions.js';
import type {
  SystemAuditLogPaginatedResult,
  SystemAuditLogQueryFilter,
  SystemAuditLogRecord,
  SystemAuditLogsRepositoryPort,
  SystemAuditLogsSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-types/superadmin-system-audit-logs-types.js';

export type {
  SystemAuditLogPaginatedResult,
  SystemAuditLogQueryFilter,
  SystemAuditLogRecord,
  SystemAuditLogsRepositoryPort,
  SystemAuditLogsSummary,
};

@Injectable()
export class SuperadminSystemAuditLogsStoreRepository implements SystemAuditLogsRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SystemAuditLogsInternalException(
      'SYSTEM_AUDIT_LOGS_DATASOURCE_UNAVAILABLE',
      'System audit logs data source is not initialized',
    );
  }

  async list(filter: SystemAuditLogQueryFilter = {}): Promise<readonly SystemAuditLogRecord[]> {
    const result = await this.listPaginated(filter);
    return result.items;
  }

  async listPaginated(filter: SystemAuditLogQueryFilter = {}): Promise<SystemAuditLogPaginatedResult> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, Number.isFinite(filter.page) ? Number(filter.page) : 1);
    const limit = Math.min(200, Math.max(1, Number.isFinite(filter.limit) ? Number(filter.limit) : 25));

    const conditions: string[] = [];
    const params: unknown[] = [];

    const trimmedAction = filter.action?.trim();
    if (trimmedAction && trimmedAction !== 'All Actions') {
      if (trimmedAction === 'Created') {
        conditions.push(
          `(operation ILIKE '%CREATE%' OR operation ILIKE '%INSERT%' OR operation = 'Created')`,
        );
      } else if (trimmedAction === 'Deleted') {
        conditions.push(
          `(operation ILIKE '%DELETE%' OR operation ILIKE '%REMOVE%' OR operation = 'Deleted')`,
        );
      } else if (trimmedAction === 'Fee_Collected') {
        conditions.push(
          `(operation ILIKE '%FEE%' OR operation ILIKE '%PAYMENT%' OR operation = 'Fee_Collected')`,
        );
      } else if (trimmedAction === 'Updated') {
        conditions.push(
          `(operation NOT ILIKE '%CREATE%' AND operation NOT ILIKE '%INSERT%' AND operation NOT ILIKE '%DELETE%' AND operation NOT ILIKE '%REMOVE%' AND operation NOT ILIKE '%FEE%' AND operation NOT ILIKE '%PAYMENT%')`,
        );
      } else {
        params.push(trimmedAction);
        conditions.push(`operation = $${params.length}`);
      }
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
        `(id::text ILIKE $${idx} OR operation ILIKE $${idx} OR COALESCE(actor_id::text, 'system') ILIKE $${idx} OR COALESCE(resource_type, '') ILIKE $${idx} OR COALESCE(resource_id, '') ILIKE $${idx} OR COALESCE(ip_address::text, '') ILIKE $${idx} OR COALESCE(detail, '') ILIKE $${idx} OR COALESCE(reason, '') ILIKE $${idx})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE operation ILIKE '%CREATE%' OR operation ILIKE '%INSERT%' OR operation = 'Created')::int AS created_count,
                COUNT(*) FILTER (WHERE operation ILIKE '%DELETE%' OR operation ILIKE '%REMOVE%' OR operation = 'Deleted')::int AS deleted_count,
                COUNT(DISTINCT COALESCE(actor_id::text, 'system'))::int AS unique_actors
         FROM public.audit_logs
         ${whereClause}`,
        params,
      )) as Array<{
        total?: number | string;
        created_count?: number | string;
        deleted_count?: number | string;
        unique_actors?: number | string;
      }>;

      const countRow = countRows[0];
      const total = Number(countRow?.total ?? 0);
      const summary: SystemAuditLogsSummary = {
        total,
        createdCount: Number(countRow?.created_count ?? 0),
        deletedCount: Number(countRow?.deleted_count ?? 0),
        uniqueActors: Number(countRow?.unique_actors ?? 0),
      };

      const dataParams = [...params, limit, offset];
      const rows = (await ds.query(
        `SELECT id::text AS id,
                COALESCE(actor_id::text, 'system') AS "actorId",
                actor_role AS "actorRole",
                operation AS action,
                occurred_at::text AS "occurredAt",
                outcome,
                resource_type AS "resourceType",
                resource_id AS "resourceId",
                library_id::text AS "libraryId",
                request_id::text AS "requestId",
                ip_address::text AS ip,
                reason,
                detail
         FROM public.audit_logs
         ${whereClause}
         ORDER BY occurred_at DESC
         LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
        dataParams,
      )) as SystemAuditLogRecord[];

      return { total, page, limit, summary, items: rows };
    } catch (error) {
      throw new SystemAuditLogsInternalException(
        'SYSTEM_AUDIT_LOGS_QUERY_FAILED',
        `Failed to query system audit logs: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }
  }
}
