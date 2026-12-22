// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for usage-quota-requests (SQL filtering, pagination, atomic status transitions, transactional audit & outbox).
// FLOW: UsageQuotaRequests Services -> SuperadminUsageQuotaRequestsSearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import {
  SuperadminUsageQuotaRequestsConflictException,
  SuperadminUsageQuotaRequestsInternalException,
  SuperadminUsageQuotaRequestsNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import {
  QUOTA_REQUEST_SELECT_COLUMNS,
  QUOTA_REQUEST_SUMMARY_SQL,
  UUID_REGEX,
  buildQuotaListWhereClause,
  mapQuotaRequestRow,
  mapQuotaRequestsPgError,
  mapQuotaSummaryRow,
  normalizeAuditMeta,
  type QuotaRequestRow,
  type QuotaSummaryRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.helpers.js';

import type {
  QuotaRequestRecord,
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@Injectable()
export class SuperadminUsageQuotaRequestsSearchRepository implements QuotaRequestsRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) return this.dataSource;
    throw new SuperadminUsageQuotaRequestsInternalException('USAGE.QUOTA_REQUESTS.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(`SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`, [actorId])) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async allAsync(): Promise<readonly QuotaRequestRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(`SELECT ${QUOTA_REQUEST_SELECT_COLUMNS} FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id ASC`)) as QuotaRequestRow[];
      return rows.map((r) => mapQuotaRequestRow(r));
    } catch (error) {
      mapQuotaRequestsPgError(error, 'USAGE.QUOTA_REQUESTS.QUERY_FAILED');
    }
  }

  async findByIdAsync(id: string): Promise<QuotaRequestRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(`SELECT ${QUOTA_REQUEST_SELECT_COLUMNS} FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`, [id])) as QuotaRequestRow[];
      return rows[0] ? mapQuotaRequestRow(rows[0]) : null;
    } catch (error) {
      mapQuotaRequestsPgError(error, 'USAGE.QUOTA_REQUESTS.QUERY_FAILED');
    }
  }

  async listAsync(status?: string): Promise<readonly QuotaRequestRecord[]> {
    return (await this.findPageAsync({ status, page: 1, limit: 100 })).items;
  }

  async getKpisAsync(): Promise<QuotaRequestsKpiSummary> {
    const ds = this.assertReadableSource();
    try {
      return mapQuotaSummaryRow(((await ds.query(QUOTA_REQUEST_SUMMARY_SQL)) as QuotaSummaryRow[])[0]);
    } catch (error) {
      mapQuotaRequestsPgError(error, 'USAGE.QUOTA_REQUESTS.QUERY_FAILED');
    }
  }

  async findPageAsync(filter: {
    status?: string;
    resourceType?: string;
    search?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly QuotaRequestRecord[];
    total: number;
    page: number;
    limit: number;
    summary: QuotaRequestsKpiSummary;
  }> {
    const ds = this.assertReadableSource();
    const { whereClause, params } = buildQuotaListWhereClause(filter);
    const pageParams = [...params, filter.limit, (filter.page - 1) * filter.limit];
    try {
      const [countRows, summaryRows, itemRows] = await Promise.all([
        ds.query(`SELECT COUNT(*)::int AS total FROM public.superadmin_usage_quota_requests_records WHERE ${whereClause}`, params) as Promise<Array<{ total: number }>>,
        ds.query(QUOTA_REQUEST_SUMMARY_SQL) as Promise<QuotaSummaryRow[]>,
        ds.query(`SELECT ${QUOTA_REQUEST_SELECT_COLUMNS} FROM public.superadmin_usage_quota_requests_records WHERE ${whereClause} ORDER BY updated_at DESC, id ASC LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`, pageParams) as Promise<QuotaRequestRow[]>,
      ]);
      return {
        items: itemRows.map((row) => mapQuotaRequestRow(row)),
        total: Number(countRows[0]?.total ?? 0),
        page: filter.page,
        limit: filter.limit,
        summary: mapQuotaSummaryRow(summaryRows[0]),
      };
    } catch (error) {
      mapQuotaRequestsPgError(error, 'USAGE.QUOTA_REQUESTS.QUERY_FAILED');
    }
  }

  async saveAsync(
    record: QuotaRequestRecord,
    operation: 'APPROVE_QUOTA_REQUEST' | 'REJECT_QUOTA_REQUEST',
    actor: QuotaRequestsActorContext,
  ): Promise<void> {
    const ds = this.assertReadableSource();
    const meta = normalizeAuditMeta(actor);
    try {
      await ds.transaction(async (tx) => {
        const updatedRows = (await tx.query(
          `UPDATE public.superadmin_usage_quota_requests_records
           SET approved_limit = $2, addon_fee_monthly_inr = $3, status = $4, review_notes = $5, rejection_reason = $6,
               reviewed_at = $7::timestamptz, reviewed_by = $8, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL AND UPPER(status) = 'PENDING' RETURNING id`,
          [record.id, record.approvedLimit ?? null, Number(record.addonFeeMonthlyInr ?? 0), record.status, record.reviewNotes ?? null, record.rejectionReason ?? null, record.reviewedAt ?? new Date().toISOString(), record.reviewedBy ?? null],
        )) as Array<{ id: string }>;
        if (updatedRows.length === 0) {
          const existing = (await tx.query(`SELECT status FROM public.superadmin_usage_quota_requests_records WHERE id = $1 AND deleted_at IS NULL LIMIT 1`, [record.id])) as Array<{ status: string }>;
          if (existing.length === 0) throw new SuperadminUsageQuotaRequestsNotFoundException(record.id);
          throw new SuperadminUsageQuotaRequestsConflictException(`USAGE.QUOTA_REQUESTS.ALREADY_REVIEWED:${existing[0].status}`);
        }
        const actorUuid = await this.resolveAuditableActorId(tx, actor.actorId);
        await tx.query(
          `INSERT INTO public.audit_logs (id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, ip_address)
           VALUES ($1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS', 'QUOTA_REQUEST', $5::text, $6::uuid, $7::jsonb, $8::inet)`,
          [randomUUID(), actorUuid, meta.actorRole, operation, record.id, meta.requestId, JSON.stringify({ requestId: record.id, libraryId: record.libraryId, status: record.status, approvedLimit: record.approvedLimit, addonFeeMonthlyInr: record.addonFeeMonthlyInr }), meta.ipAddress],
        );
        const eventType = operation === 'APPROVE_QUOTA_REQUEST' ? SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.APPROVED : SUPERADMIN_USAGE_QUOTA_REQUESTS_EVENTS.REJECTED;
        const aggregateId = UUID_REGEX.test(record.id) ? record.id : actorUuid ?? randomUUID();
        await tx.query(
          `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
           VALUES ($1::uuid, $2::uuid, $3::text, $4::uuid, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [randomUUID(), randomUUID(), eventType, aggregateId, JSON.stringify({ requestId: record.id, libraryId: record.libraryId, status: record.status, actorId: actor.actorId })],
        );
      });
    } catch (error) {
      if (error instanceof SuperadminUsageQuotaRequestsNotFoundException || error instanceof SuperadminUsageQuotaRequestsConflictException) throw error;
      mapQuotaRequestsPgError(error, 'USAGE.QUOTA_REQUESTS.PERSIST_FAILED');
    }
  }
}
