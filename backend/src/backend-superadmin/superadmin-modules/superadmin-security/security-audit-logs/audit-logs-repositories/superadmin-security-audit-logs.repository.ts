// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for security-audit-logs (Rule 7, Rule 89).
// FLOW: SuperadminSecurityAuditLogsService -> SuperadminSecurityAuditLogsRepository -> PostgreSQL (superadmin_security_audit_logs_records)

import { HttpException, Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SUPERADMIN_SECURITY_AUDIT_LOGS_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-constants/superadmin-security-audit-logs-constants.js';
import {
  SuperadminSecurityAuditLogsInternalException,
  SuperadminSecurityAuditLogsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-exceptions/superadmin-security-audit-logs-exceptions.js';

import type {
  SuperadminSecurityAuditLogItemDto,
  SuperadminSecurityAuditLogsPaginationMetaDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-dto/superadmin-security-audit-logs-query.dto.js';
import type { SecurityAuditLogFilter } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-types/superadmin-security-audit-logs-types.js';

export type { SecurityAuditLogFilter };

interface SecurityAuditLogRow {
  readonly id: string;
  readonly actor_id: string;
  readonly operation: string;
  readonly resource_type: string;
  readonly resource_id: string;
  readonly occurred_at: Date | string;
}

const { ERROR_CODES, MAX_LIMIT, MAX_PAGE, DEFAULT_LIMIT, DEFAULT_PAGE } = SUPERADMIN_SECURITY_AUDIT_LOGS_CONSTANTS;

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function mapAuditLogsPgError(err: unknown): HttpException {
  if (err instanceof HttpException) return err;
  const rawObj = err && typeof err === 'object' ? (err as { code?: unknown; driverError?: { code?: unknown } }) : null;
  const pgCode =
    rawObj?.code !== undefined
      ? String(rawObj.code)
      : rawObj?.driverError?.code !== undefined
        ? String(rawObj.driverError.code)
        : '';
  if (pgCode === '22P02' || pgCode === '23503' || pgCode === '23514') {
    return new SuperadminSecurityAuditLogsValidationException(
      ERROR_CODES.VALIDATION_FAILED,
      'Invalid security audit logs query parameters.',
      'errors.validationFailed',
    );
  }
  return new SuperadminSecurityAuditLogsInternalException(
    ERROR_CODES.QUERY_FAILED,
    'Failed to query security audit logs from PostgreSQL.',
    'errors.queryFailed',
  );
}

/**
 * superadmin-security-audit-logs.repository implementation.
 */
@Injectable()
export class SuperadminSecurityAuditLogsRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSecurityAuditLogsInternalException(
      ERROR_CODES.DATASOURCE_UNAVAILABLE,
      'Authoritative PostgreSQL DataSource is not initialized for security audit logs.',
      'errors.datasourceUnavailable',
    );
  }

  /**
   * Queries security audit logs from PostgreSQL with optional filtering, deterministic ordering, and pagination.
   */
  async findByFilterAsync(
    filter: SecurityAuditLogFilter = {},
  ): Promise<{
    readonly total: number;
    readonly items: readonly SuperadminSecurityAuditLogItemDto[];
    readonly meta: SuperadminSecurityAuditLogsPaginationMetaDto;
  }> {
    const ds = this.assertReadableSource();
    const rawPage = filter.page ?? DEFAULT_PAGE;
    const rawLimit = filter.limit ?? DEFAULT_LIMIT;
    if (!Number.isInteger(rawPage) || rawPage < 1 || rawPage > MAX_PAGE) {
      throw new SuperadminSecurityAuditLogsValidationException(
        ERROR_CODES.VALIDATION_FAILED,
        `Page must be an integer between 1 and ${MAX_PAGE}.`,
        'errors.validationFailed',
      );
    }
    const page = rawPage;
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isInteger(rawLimit) ? rawLimit : DEFAULT_LIMIT));
    const offset = (page - 1) * limit;

    try {
      const conditions: string[] = ['deleted_at IS NULL'];
      const params: unknown[] = [];

      if (filter.operation?.trim()) {
        params.push(`%${escapeLikePattern(filter.operation.trim())}%`);
        conditions.push(`operation ILIKE $${params.length} ESCAPE '\\'`);
      }
      if (filter.actorId?.trim()) {
        params.push(`%${escapeLikePattern(filter.actorId.trim())}%`);
        conditions.push(`actor_id ILIKE $${params.length} ESCAPE '\\'`);
      }

      const whereClause = `WHERE ${conditions.join(' AND ')}`;
      const queryParams = [...params, limit, offset];
      const [countRows, rows] = await Promise.all([
        ds.query(
          `SELECT COUNT(*)::int AS total FROM public.superadmin_security_audit_logs_records ${whereClause}`,
          params,
        ) as Promise<Array<{ total: number }>>,
        ds.query(
          `SELECT id, actor_id, operation, resource_type, resource_id, occurred_at
           FROM public.superadmin_security_audit_logs_records
           ${whereClause}
           ORDER BY occurred_at DESC, id DESC
           LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`,
          queryParams,
        ) as Promise<SecurityAuditLogRow[]>,
      ]);

      const total = Number(countRows[0]?.total ?? 0);
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const items: SuperadminSecurityAuditLogItemDto[] = rows.map((row) => ({
        id: row.id,
        actorId: row.actor_id,
        operation: row.operation,
        resourceType: row.resource_type,
        resourceId: row.resource_id,
        occurredAt:
          row.occurred_at instanceof Date ? row.occurred_at.toISOString() : String(row.occurred_at),
      }));

      return {
        total,
        items,
        meta: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    } catch (err) {
      throw mapAuditLogsPgError(err);
    }
  }
}
