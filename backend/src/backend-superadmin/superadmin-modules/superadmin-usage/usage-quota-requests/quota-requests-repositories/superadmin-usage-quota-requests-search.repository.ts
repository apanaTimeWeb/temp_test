// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for usage-quota-requests (SQL filtering, pagination, transactional audit & outbox).
// FLOW: UsageQuotaRequests Services -> SuperadminUsageQuotaRequestsSearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminUsageQuotaRequestsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import type {
  QuotaRequestRecord,
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(actor: QuotaRequestsActorContext): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = actor.requestId && UUID_REGEX.test(actor.requestId) ? actor.requestId : null;
  const actorRole = actor.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = actor.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%')
      ? ipCandidate
      : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminUsageQuotaRequestsSearchRepository implements QuotaRequestsRepositoryPort {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminUsageQuotaRequestsInternalException('USAGE.QUOTA_REQUESTS.DATASOURCE_UNAVAILABLE');
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  async allAsync(): Promise<readonly QuotaRequestRecord[]> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: QuotaRequestRecord }>;
      return rows.map((r) => r.payload);
    } catch (error) {
      if (error instanceof SuperadminUsageQuotaRequestsInternalException) throw error;
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async findByIdAsync(id: string): Promise<QuotaRequestRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as Array<{ payload: QuotaRequestRecord }>;
      return rows[0]?.payload ?? null;
    } catch (error) {
      if (error instanceof SuperadminUsageQuotaRequestsInternalException) throw error;
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async listAsync(status?: string): Promise<readonly QuotaRequestRecord[]> {
    const result = await this.findPageAsync({ status, page: 1, limit: 100 });
    return result.items;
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
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: unknown[] = [];

    const status = filter.status?.trim();
    if (status && status.toUpperCase() !== 'ALL') {
      params.push(status.toUpperCase());
      conditions.push(`UPPER(COALESCE(payload->>'status', '')) = $${params.length}`);
    }

    const resourceType = filter.resourceType?.trim();
    if (resourceType && resourceType.toUpperCase() !== 'ALL') {
      params.push(resourceType.toUpperCase());
      conditions.push(`UPPER(COALESCE(payload->>'resourceType', '')) = $${params.length}`);
    }

    const search = filter.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR COALESCE(payload->>'libraryName', '') ILIKE ${p} OR COALESCE(payload->>'planName', '') ILIKE ${p} OR COALESCE(payload->>'businessJustification', '') ILIKE ${p} OR COALESCE(payload->'submittedBy'->>'name', '') ILIKE ${p})`,
      );
    }

    const whereClause = conditions.join(' AND ');
    const offset = (filter.page - 1) * filter.limit;

    try {
      const countRows = (await ds.query(
        `SELECT COUNT(*)::int AS total FROM public.superadmin_usage_quota_requests_records WHERE ${whereClause}`,
        params,
      )) as Array<{ total: number }>;
      const total = Number(countRows[0]?.total ?? 0);

      const summaryRows = (await ds.query(
        `SELECT
           COUNT(*)::int AS total_requests,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'status', '')) = 'PENDING')::int AS pending_count,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'status', '')) = 'APPROVED')::int AS approved_count,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'status', '')) = 'REJECTED')::int AS rejected_count,
           COUNT(*) FILTER (WHERE UPPER(COALESCE(payload->>'resourceType', '')) = 'BRANCH')::int AS branch_count,
           COALESCE(SUM(CASE WHEN UPPER(COALESCE(payload->>'status', '')) = 'APPROVED' THEN COALESCE((payload->>'addonFeeMonthlyInr')::numeric, 0) ELSE 0 END), 0)::float AS addon_mrr
         FROM public.superadmin_usage_quota_requests_records
         WHERE deleted_at IS NULL`,
      )) as Array<{
        total_requests?: number;
        pending_count?: number;
        approved_count?: number;
        rejected_count?: number;
        branch_count?: number;
        addon_mrr?: number;
      }>;

      const s = summaryRows[0];
      const pendingCount = Number(s?.pending_count ?? 0);
      const summary: QuotaRequestsKpiSummary = {
        totalRequests: Number(s?.total_requests ?? 0),
        pendingCount,
        pendingReviewCount: pendingCount,
        approvedCount: Number(s?.approved_count ?? 0),
        rejectedCount: Number(s?.rejected_count ?? 0),
        branchExpansionRequestsCount: Number(s?.branch_count ?? 0),
        totalAddonMrrInr: Math.round(Number(s?.addon_mrr ?? 0) * 100) / 100,
      };

      const pageParams = [...params, filter.limit, offset];
      const itemRows = (await ds.query(
        `SELECT payload
         FROM public.superadmin_usage_quota_requests_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as Array<{ payload: QuotaRequestRecord }>;

      return {
        items: itemRows.map((row) => row.payload),
        total,
        page: filter.page,
        limit: filter.limit,
        summary,
      };
    } catch (error) {
      if (error instanceof SuperadminUsageQuotaRequestsInternalException) throw error;
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.QUERY_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }

  async saveAsync(
    record: QuotaRequestRecord,
    operation: 'APPROVE_QUOTA_REQUEST' | 'REJECT_QUOTA_REQUEST',
    actor: QuotaRequestsActorContext,
  ): Promise<void> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_usage_quota_requests_records (id, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW(), deleted_at = NULL`,
          [record.id, JSON.stringify(record)],
        );

        const auditableActorId = await this.resolveAuditableActorId(tx, actor.actorId);
        const normalizedMeta = normalizeAuditMeta(actor);

        await tx.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, actor_role, operation, occurred_at, outcome,
             resource_type, resource_id, request_id, new_value, ip_address
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
             'QUOTA_REQUEST', $5, $6::uuid, $7::jsonb, $8::inet
           )`,
          [
            randomUUID(),
            auditableActorId,
            normalizedMeta.actorRole,
            operation,
            record.id,
            normalizedMeta.requestId,
            JSON.stringify({
              requestId: record.id,
              libraryId: record.libraryId,
              status: record.status,
              approvedLimit: record.approvedLimit,
              addonFeeMonthlyInr: record.addonFeeMonthlyInr,
            }),
            normalizedMeta.ipAddress,
          ],
        );

        const outboxAggregateId = UUID_REGEX.test(record.id)
          ? record.id
          : auditableActorId ?? randomUUID();

        await tx.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload,
             schema_version, available_at, attempt_count, status
           ) VALUES (
             $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
             1, CURRENT_TIMESTAMP, 0, 'PENDING'
           )`,
          [
            randomUUID(),
            randomUUID(),
            operation === 'APPROVE_QUOTA_REQUEST'
              ? 'superadmin.usage.quota_requests.approved'
              : 'superadmin.usage.quota_requests.rejected',
            outboxAggregateId,
            JSON.stringify({
              requestId: record.id,
              libraryId: record.libraryId,
              status: record.status,
              actorId: actor.actorId,
            }),
          ],
        );
      });
    } catch (error) {
      if (error instanceof SuperadminUsageQuotaRequestsInternalException) throw error;
      throw new SuperadminUsageQuotaRequestsInternalException(
        `USAGE.QUOTA_REQUESTS.PERSIST_FAILED:${error instanceof Error ? error.message : 'unknown'}`,
      );
    }
  }
}
