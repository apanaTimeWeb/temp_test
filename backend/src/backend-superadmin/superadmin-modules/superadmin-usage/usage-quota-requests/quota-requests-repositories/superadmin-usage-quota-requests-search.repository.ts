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

const QUOTA_REQUEST_SELECT_COLUMNS =
  'id, library_id, library_name, plan_name, resource_type, current_usage, current_limit, requested_limit, unit, business_justification, submitted_by_name, submitted_by_email, submitted_by_role, submitted_at, approved_limit, addon_fee_monthly_inr, status, review_notes, rejection_reason, requested_at, reviewed_at, reviewed_by';

interface QuotaRequestRow {
  readonly id: string;
  readonly library_id: string;
  readonly library_name: string;
  readonly plan_name: string | null;
  readonly resource_type: QuotaRequestRecord['resourceType'];
  readonly current_usage: string | number | null;
  readonly current_limit: number;
  readonly requested_limit: number;
  readonly unit: string | null;
  readonly business_justification: string | null;
  readonly submitted_by_name: string | null;
  readonly submitted_by_email: string | null;
  readonly submitted_by_role: string | null;
  readonly submitted_at: Date | string | null;
  readonly approved_limit: number | null;
  readonly addon_fee_monthly_inr: string | number;
  readonly status: QuotaRequestRecord['status'];
  readonly review_notes: string | null;
  readonly rejection_reason: string | null;
  readonly requested_at: Date | string | null;
  readonly reviewed_at: Date | string | null;
  readonly reviewed_by: string | null;
}

function toIsoOptional(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapQuotaRequestRow(row: QuotaRequestRow): QuotaRequestRecord {
  const submittedAt = toIsoOptional(row.submitted_at);
  const requestedAt = toIsoOptional(row.requested_at);
  const reviewedAt = toIsoOptional(row.reviewed_at);
  const hasSubmitter =
    row.submitted_by_name != null || row.submitted_by_email != null || row.submitted_by_role != null;
  return {
    id: row.id,
    libraryId: row.library_id,
    libraryName: row.library_name,
    ...(row.plan_name != null ? { planName: row.plan_name } : {}),
    resourceType: row.resource_type,
    ...(row.current_usage != null ? { currentUsage: Number(row.current_usage) } : {}),
    currentLimit: Number(row.current_limit ?? 0),
    requestedLimit: Number(row.requested_limit ?? 0),
    ...(row.unit != null ? { unit: row.unit } : {}),
    ...(row.business_justification != null ? { businessJustification: row.business_justification } : {}),
    ...(hasSubmitter
      ? {
          submittedBy: {
            name: row.submitted_by_name ?? '',
            email: row.submitted_by_email ?? '',
            role: row.submitted_by_role ?? '',
          },
        }
      : {}),
    ...(submittedAt !== undefined ? { submittedAt } : {}),
    approvedLimit: row.approved_limit != null ? Number(row.approved_limit) : null,
    addonFeeMonthlyInr: Number(row.addon_fee_monthly_inr ?? 0),
    status: row.status,
    ...(row.review_notes != null ? { reviewNotes: row.review_notes } : {}),
    ...(row.rejection_reason != null ? { rejectionReason: row.rejection_reason } : {}),
    requestedAt: requestedAt ?? new Date().toISOString(),
    ...(reviewedAt !== undefined ? { reviewedAt } : {}),
    ...(row.reviewed_by != null ? { reviewedBy: row.reviewed_by } : {}),
  };
}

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
        `SELECT ${QUOTA_REQUEST_SELECT_COLUMNS} FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as QuotaRequestRow[];
      return rows.map((r) => mapQuotaRequestRow(r));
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
        `SELECT ${QUOTA_REQUEST_SELECT_COLUMNS} FROM public.superadmin_usage_quota_requests_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as QuotaRequestRow[];
      return rows[0] ? mapQuotaRequestRow(rows[0]) : null;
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
      conditions.push(`UPPER(status) = $${params.length}`);
    }

    const resourceType = filter.resourceType?.trim();
    if (resourceType && resourceType.toUpperCase() !== 'ALL') {
      params.push(resourceType.toUpperCase());
      conditions.push(`UPPER(resource_type) = $${params.length}`);
    }

    const search = filter.search?.trim();
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(id ILIKE ${p} OR library_name ILIKE ${p} OR COALESCE(plan_name, '') ILIKE ${p} OR COALESCE(business_justification, '') ILIKE ${p} OR COALESCE(submitted_by_name, '') ILIKE ${p})`,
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
           COUNT(*) FILTER (WHERE UPPER(status) = 'PENDING')::int AS pending_count,
           COUNT(*) FILTER (WHERE UPPER(status) = 'APPROVED')::int AS approved_count,
           COUNT(*) FILTER (WHERE UPPER(status) = 'REJECTED')::int AS rejected_count,
           COUNT(*) FILTER (WHERE UPPER(resource_type) = 'BRANCH')::int AS branch_count,
           COALESCE(SUM(CASE WHEN UPPER(status) = 'APPROVED' THEN COALESCE(addon_fee_monthly_inr, 0) ELSE 0 END), 0)::float AS addon_mrr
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
        `SELECT ${QUOTA_REQUEST_SELECT_COLUMNS}
         FROM public.superadmin_usage_quota_requests_records
         WHERE ${whereClause}
         ORDER BY updated_at DESC, id ASC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      )) as QuotaRequestRow[];

      return {
        items: itemRows.map((row) => mapQuotaRequestRow(row)),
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
          `INSERT INTO public.superadmin_usage_quota_requests_records (
             id, library_id, library_name, plan_name, resource_type, current_usage, current_limit,
             requested_limit, unit, business_justification, submitted_by_name, submitted_by_email,
             submitted_by_role, submitted_at, approved_limit, addon_fee_monthly_inr, status,
             review_notes, rejection_reason, requested_at, reviewed_at, reviewed_by,
             updated_at, deleted_at
           )
           VALUES (
             $1, $2, $3, $4, $5, $6, $7,
             $8, $9, $10, $11, $12,
             $13, $14::timestamptz, $15, $16, $17,
             $18, $19, $20::timestamptz, $21::timestamptz, $22,
             NOW(), NULL
           )
           ON CONFLICT (id) DO UPDATE SET
             library_id = EXCLUDED.library_id,
             library_name = EXCLUDED.library_name,
             plan_name = EXCLUDED.plan_name,
             resource_type = EXCLUDED.resource_type,
             current_usage = EXCLUDED.current_usage,
             current_limit = EXCLUDED.current_limit,
             requested_limit = EXCLUDED.requested_limit,
             unit = EXCLUDED.unit,
             business_justification = EXCLUDED.business_justification,
             submitted_by_name = EXCLUDED.submitted_by_name,
             submitted_by_email = EXCLUDED.submitted_by_email,
             submitted_by_role = EXCLUDED.submitted_by_role,
             submitted_at = EXCLUDED.submitted_at,
             approved_limit = EXCLUDED.approved_limit,
             addon_fee_monthly_inr = EXCLUDED.addon_fee_monthly_inr,
             status = EXCLUDED.status,
             review_notes = EXCLUDED.review_notes,
             rejection_reason = EXCLUDED.rejection_reason,
             requested_at = EXCLUDED.requested_at,
             reviewed_at = EXCLUDED.reviewed_at,
             reviewed_by = EXCLUDED.reviewed_by,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            record.id,
            record.libraryId ?? '',
            record.libraryName ?? '',
            record.planName ?? null,
            record.resourceType ?? '',
            record.currentUsage ?? null,
            Number(record.currentLimit ?? 0),
            Number(record.requestedLimit ?? 0),
            record.unit ?? null,
            record.businessJustification ?? null,
            record.submittedBy?.name ?? null,
            record.submittedBy?.email ?? null,
            record.submittedBy?.role ?? null,
            record.submittedAt ?? null,
            record.approvedLimit ?? null,
            Number(record.addonFeeMonthlyInr ?? 0),
            record.status ?? 'PENDING',
            record.reviewNotes ?? null,
            record.rejectionReason ?? null,
            record.requestedAt ?? null,
            record.reviewedAt ?? null,
            record.reviewedBy ?? null,
          ],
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
