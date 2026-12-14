// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for security-audit-logs (Rule 7, Rule 89).
// FLOW: SuperadminSecurityAuditLogsService -> SuperadminSecurityAuditLogsRepository -> PostgreSQL (superadmin_security_audit_logs_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminSecurityAuditLogsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-exceptions/superadmin-security-audit-logs-exceptions.js';
import type { SuperadminSecurityAuditLogItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';

export interface SecurityAuditLogFilter {
  readonly operation?: string;
  readonly actorId?: string;
  readonly page?: number;
  readonly limit?: number;
}

interface SecurityAuditLogRow {
  readonly id: string;
  readonly actor_id: string;
  readonly operation: string;
  readonly resource_type: string;
  readonly resource_id: string;
  readonly occurred_at: Date | string;
}

/**
 * superadmin-security-audit-logs.repository implementation.
 */
@Injectable()
export class SuperadminSecurityAuditLogsRepository {
  private logs: SuperadminSecurityAuditLogItemDto[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminSecurityAuditLogsInternalException(
      'SECURITY.AUDIT_LOGS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for security audit logs.',
    );
  }

  /**
   * @description Seeds audit log items strictly for offline unit test harnesses.
   */
  seed(items: readonly SuperadminSecurityAuditLogItemDto[]): void {
    this.logs = [...items];
    this.seeded = true;
  }

  /**
   * @description Queries security audit logs from PostgreSQL with optional filtering and pagination.
   */
  async findByFilterAsync(
    filter: SecurityAuditLogFilter = {},
  ): Promise<{ readonly total: number; readonly items: readonly SuperadminSecurityAuditLogItemDto[] }> {
    const ds = this.assertReadableSource();
    const page = Math.max(1, filter.page ?? 1);
    const limit = Math.min(100, Math.max(1, filter.limit ?? 20));
    const offset = (page - 1) * limit;

    if (ds) {
      try {
        const conditions: string[] = ['deleted_at IS NULL'];
        const params: unknown[] = [];

        if (filter.operation) {
          params.push(filter.operation);
          conditions.push(`operation = $${params.length}`);
        }
        if (filter.actorId) {
          params.push(filter.actorId);
          conditions.push(`actor_id = $${params.length}`);
        }

        const whereClause = `WHERE ${conditions.join(' AND ')}`;
        const countRows = (await ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_security_audit_logs_records ${whereClause}`,
          params,
        )) as Array<{ total: number }>;

        const total = Number(countRows[0]?.total ?? 0);
        const queryParams = [...params, limit, offset];
        const rows = (await ds.query(
          `SELECT id, actor_id, operation, resource_type, resource_id, occurred_at
           FROM public.superadmin_security_audit_logs_records
           ${whereClause}
           ORDER BY occurred_at DESC
           LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
          queryParams,
        )) as SecurityAuditLogRow[];

        const items: SuperadminSecurityAuditLogItemDto[] = rows.map((row) => ({
          id: row.id,
          actorId: row.actor_id,
          operation: row.operation,
          resourceType: row.resource_type,
          resourceId: row.resource_id,
          occurredAt:
            row.occurred_at instanceof Date
              ? row.occurred_at.toISOString()
              : String(row.occurred_at),
        }));
        return { total, items };
      } catch (err) {
        if (err instanceof SuperadminSecurityAuditLogsInternalException) throw err;
        throw new SuperadminSecurityAuditLogsInternalException(
          'SECURITY.AUDIT_LOGS.QUERY_FAILED',
          'Failed to query security audit logs from PostgreSQL.',
        );
      }
    }

    const filtered = this.logs.filter((item) => {
      if (filter.operation && item.operation !== filter.operation) return false;
      if (filter.actorId && item.actorId !== filter.actorId) return false;
      return true;
    });
    return {
      total: filtered.length,
      items: filtered.slice(offset, offset + limit),
    };
  }
}
