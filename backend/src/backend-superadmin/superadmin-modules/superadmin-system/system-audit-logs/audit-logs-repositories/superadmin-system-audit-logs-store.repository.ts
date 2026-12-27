// RESPONSIBILITY: Fail-closed PostgreSQL repository for superadmin-system-audit-logs (read-only public.audit_logs).
// FLOW: SuperadminSystemAuditLogsService -> SuperadminSystemAuditLogsStoreRepository -> PostgreSQL (public.audit_logs)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-constants/superadmin-system-audit-logs-constants.js';
import {
  SystemAuditLogsBadRequestException,
  SystemAuditLogsInternalException,
} from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-exceptions/superadmin-system-audit-logs-exceptions.js';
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

export function escapeAuditLogLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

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
    const rawPage = Number.isFinite(filter.page) ? Number(filter.page) : SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.DEFAULT_PAGE;
    const rawLimit = Number.isFinite(filter.limit) ? Number(filter.limit) : SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.DEFAULT_LIMIT;
    const page = Math.min(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_PAGE, Math.max(1, Math.trunc(rawPage)));
    const limit = Math.min(SUPERADMIN_SYSTEM_AUDIT_LOGS_LIMITS.MAX_LIMIT, Math.max(1, Math.trunc(rawLimit)));

    const conditions: string[] = [];
    const params: unknown[] = [];

    const trimmedAction = filter.action?.trim();
    if (trimmedAction && trimmedAction !== 'All Actions') {
      if (trimmedAction === 'Created') {
        conditions.push(`(operation ILIKE '%CREATE%' OR operation ILIKE '%INSERT%' OR operation = 'Created')`);
      } else if (trimmedAction === 'Deleted') {
        conditions.push(`(operation ILIKE '%DELETE%' OR operation ILIKE '%REMOVE%' OR operation = 'Deleted')`);
      } else if (trimmedAction === 'Fee_Collected') {
        conditions.push(`(operation ILIKE '%FEE%' OR operation ILIKE '%PAYMENT%' OR operation = 'Fee_Collected')`);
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
      params.push(`%${escapeAuditLogLikePattern(filter.search.trim())}%`);
      const idx = params.length;
      conditions.push(
        `(id::text ILIKE $${idx} ESCAPE '\\' OR operation ILIKE $${idx} ESCAPE '\\' OR COALESCE(actor_id::text, 'system') ILIKE $${idx} ESCAPE '\\' OR COALESCE(resource_type, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(resource_id, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(ip_address::text, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(detail, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(reason, '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
    const isValidCalendarDate = (value: string): boolean => {
      if (!isoDateRe.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };
    const dateFrom = filter.dateFrom?.trim();
    const dateTo = filter.dateTo?.trim();
    if (dateFrom && !isValidCalendarDate(dateFrom)) {
      throw new SystemAuditLogsBadRequestException('Invalid dateFrom filter; expected YYYY-MM-DD.');
    }
    if (dateTo && !isValidCalendarDate(dateTo)) {
      throw new SystemAuditLogsBadRequestException('Invalid dateTo filter; expected YYYY-MM-DD.');
    }
    if (dateFrom && dateTo && dateFrom > dateTo) {
      throw new SystemAuditLogsBadRequestException('dateFrom must not be after dateTo.');
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`occurred_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`occurred_at < ($${params.length}::date + INTERVAL '1 day')`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;
    const dataParams = [...params, limit, offset];

    try {
      const [countRows, rows] = (await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS total,
                  COUNT(*) FILTER (WHERE operation ILIKE '%CREATE%' OR operation ILIKE '%INSERT%' OR operation = 'Created')::int AS created_count,
                  COUNT(*) FILTER (WHERE operation ILIKE '%DELETE%' OR operation ILIKE '%REMOVE%' OR operation = 'Deleted')::int AS deleted_count,
                  COUNT(DISTINCT COALESCE(actor_id::text, 'system'))::int AS unique_actors
           FROM public.audit_logs
           ${whereClause}`,
          params,
        ),
        ds.query(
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
           ORDER BY occurred_at DESC, id DESC
           LIMIT $${dataParams.length - 1}::int OFFSET $${dataParams.length}::int`,
          dataParams,
        ),
      ])) as [
        Array<{ total?: number | string; created_count?: number | string; deleted_count?: number | string; unique_actors?: number | string }>,
        SystemAuditLogRecord[],
      ];

      const countRow = countRows[0];
      const total = Number(countRow?.total ?? 0);
      const summary: SystemAuditLogsSummary = {
        total,
        createdCount: Number(countRow?.created_count ?? 0),
        deletedCount: Number(countRow?.deleted_count ?? 0),
        uniqueActors: Number(countRow?.unique_actors ?? 0),
      };

      return { total, page, limit, summary, items: rows };
    } catch (error) {
      if (error instanceof SystemAuditLogsInternalException || error instanceof SystemAuditLogsBadRequestException) {
        throw error;
      }
      const pgCode =
        error && typeof error === 'object'
          ? ((error as { code?: unknown; driverError?: { code?: unknown } }).code ??
              (error as { driverError?: { code?: unknown } }).driverError?.code)
          : undefined;
      if (pgCode === '22P02') {
        throw new SystemAuditLogsBadRequestException('Invalid system audit logs filter identifier.');
      }
      throw new SystemAuditLogsInternalException(
        'SYSTEM_AUDIT_LOGS_QUERY_FAILED',
        'Failed to retrieve system audit logs from the database.',
      );
    }
  }
}
