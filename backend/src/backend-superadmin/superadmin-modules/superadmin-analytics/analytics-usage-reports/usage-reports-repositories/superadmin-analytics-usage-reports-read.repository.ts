// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin usage analytics reports.
// FLOW: SuperadminAnalyticsUsageReportsService -> SuperadminAnalyticsUsageReportsReadRepository -> PostgreSQL (public.audit_logs)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminAnalyticsUsageReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface UsageMetricsFilter {
  libraryId?: string;
  adminId?: string;
  branchId?: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  plan?: string;
  paymentStatus?: string;
  searchQuery?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface UsageMetricsRawResult {
  totalApiCalls30d: number;
  databaseBytes: number;
}

export interface UsageOverviewAggregateResult {
  raw: UsageMetricsRawResult;
  kpis: {
    totalMembers: number;
    totalStaff: number;
    activeBranches: number;
    storageUsedGb: number;
    storageQuotaGb: number;
    apiCallsCount: number;
    smsConsumed: number;
    whatsappConsumed: number;
    consumptionBreakdown: Array<{
      label: string;
      used: number;
      limit: number;
      unit: string;
      percentage: number;
    }>;
  };
  usageTrends: Array<{
    period: string;
    apiCalls: number;
    storageGb: number;
    messagingCount: number;
  }>;
  items: Array<{
    id: string;
    libraryCode: string;
    libraryName: string;
    branchName: string;
    plan: string;
    status: 'ACTIVE' | 'PROVISIONING' | 'SUSPENDED' | 'DORMANT';
    paymentStatus: 'PAID' | 'PENDING' | 'OVERDUE';
    adminName: string;
    adminEmail: string;
    membersCount: number;
    staffCount: number;
    storageMb: number;
    apiCalls: number;
    smsCount: number;
    whatsappCount: number;
    lastActiveDate: string;
  }>;
  totalCount: number;
  page: number;
  limit: number;
  filterOptions: {
    libraries: Array<{ id: string; name: string }>;
    branches: Array<{ id: string; name: string }>;
    plans: string[];
    statuses: string[];
    paymentStatuses: string[];
    admins: Array<{ id: string; name: string }>;
  };
}

function normalizeUsageStatus(raw?: string | null): 'ACTIVE' | 'PROVISIONING' | 'SUSPENDED' | 'DORMANT' {
  const upper = String(raw ?? 'ACTIVE').toUpperCase();
  if (upper === 'ACTIVE' || upper === 'TRIAL') return 'ACTIVE';
  if (upper === 'SUSPENDED') return 'SUSPENDED';
  if (upper === 'DRAFT' || upper === 'PROVISIONING') return 'PROVISIONING';
  return 'DORMANT';
}

function normalizeUsagePaymentStatus(raw?: string | null): 'PAID' | 'PENDING' | 'OVERDUE' {
  const upper = String(raw ?? 'PENDING').toUpperCase();
  if (upper === 'PAID' || upper === 'OVERDUE') return upper;
  return 'PENDING';
}

/**
 * Read repository for superadmin usage analytics (audit event volume and PostgreSQL storage).
 */
@Injectable()
export class SuperadminAnalyticsUsageReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        'PostgreSQL DataSource is not initialized for usage analytics',
      );
    }
    return this.dataSource;
  }

  /**
   * Queries audit event volume (append-only public.audit_logs) and current database size in bytes.
   * Fails closed with SuperadminAnalyticsUsageReportsInternalException if DataSource is unavailable or queries fail.
   */
  async getUsageMetrics(filter?: UsageMetricsFilter): Promise<UsageMetricsRawResult> {
    const ds = this.assertReady();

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
      const [audit] = (await ds.query(
        `SELECT count(*)::int AS cnt FROM public.audit_logs ${whereClause}`,
        params,
      )) as Array<{ cnt?: number }>;

      const [dbSize] = (await ds.query(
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

  /**
   * Fetches complete usage KPIs, daily API trends, filter options, and paginated tenant usage rows.
   */
  async getUsageOverviewData(filter: UsageMetricsFilter = {}): Promise<UsageOverviewAggregateResult> {
    const ds = this.assertReady();
    const page = Math.max(1, Number(filter.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filter.limit ?? 10)));
    const offset = (page - 1) * limit;
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const searchPattern = filter.searchQuery?.trim() ? `%${filter.searchQuery.trim()}%` : null;

    const sortExpr =
      filter.sortBy === 'libraryName'
        ? 'l.name'
        : filter.sortBy === 'lastActiveDate'
          ? 'l.updated_at'
          : filter.sortBy === 'membersCount'
            ? 'COALESCE(p.member_limit, 0)'
            : filter.sortBy === 'storageMb'
              ? 'COALESCE(p.storage_limit_bytes, 0)'
              : 'COALESCE(act.api_calls, 0)';

    const baseParams = [
      filter.libraryId ?? null,
      filter.startDate ?? null,
      filter.endDate ?? null,
      filter.status ?? null,
      filter.plan ?? null,
      filter.paymentStatus ?? null,
      searchPattern,
      filter.adminId ?? null,
      filter.branchId ?? null,
    ];

    const joinsClause = `
      FROM public.libraries l
      LEFT JOIN LATERAL (
        SELECT s.plan_id
        FROM public.superadmin_saas_subscriptions s
        WHERE s.library_id = l.id AND s.deleted_at IS NULL
        ORDER BY s.starts_at DESC, s.created_at DESC
        LIMIT 1
      ) sub ON true
      LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
      LEFT JOIN LATERAL (
        SELECT i.payment_status
        FROM public.superadmin_billing_invoices i
        WHERE i.library_id = l.id AND i.deleted_at IS NULL
        ORDER BY i.issued_at DESC NULLS LAST, i.created_at DESC
        LIMIT 1
      ) inv ON true
      LEFT JOIN LATERAL (
        SELECT
          count(*)::int AS branch_count,
          MIN(b.name) AS primary_branch_name,
          BOOL_OR(b.id::text = $9::text OR b.name = $9::text) AS matches_branch
        FROM public.branches b
        WHERE b.library_id = l.id AND b.deleted_at IS NULL
      ) br ON true
      LEFT JOIN LATERAL (
        SELECT count(*)::int AS api_calls, MAX(al.occurred_at) AS last_event_at
        FROM public.audit_logs al
        WHERE al.library_id = l.id
          AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
          AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
      ) act ON true
    `;

    const whereClause = `
      l.deleted_at IS NULL
      AND ($1::uuid IS NULL OR l.id = $1::uuid)
      AND (
        $4::text IS NULL
        OR (UPPER($4::text) = 'ACTIVE' AND UPPER(l.status) IN ('ACTIVE', 'TRIAL'))
        OR (UPPER($4::text) = 'SUSPENDED' AND UPPER(l.status) = 'SUSPENDED')
        OR (UPPER($4::text) = 'PROVISIONING' AND UPPER(l.status) IN ('DRAFT', 'PROVISIONING'))
        OR (UPPER($4::text) = 'DORMANT' AND UPPER(l.status) NOT IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'DRAFT', 'PROVISIONING'))
        OR UPPER(l.status) = UPPER($4::text)
      )
      AND ($5::text IS NULL OR COALESCE(p.name, 'Standard') = $5::text)
      AND ($6::text IS NULL OR UPPER(COALESCE(inv.payment_status, 'PENDING')) = UPPER($6::text))
      AND (
        $7::text IS NULL
        OR l.name ILIKE $7::text
        OR l.code ILIKE $7::text
        OR COALESCE(l.contact_email, '') ILIKE $7::text
      )
      AND ($8::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $8::text)
      AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.city), ''), 'HQ') = $9::text OR COALESCE(br.matches_branch, false) = true)
    `;

    try {
      const [raw, kpiRows, trendRows, countRows, itemRows, libOptRows, branchOptRows, adminOptRows, planOptRows] = await Promise.all([
        this.getUsageMetrics({ startDate: filter.startDate, endDate: filter.endDate }),

        ds.query(
          `SELECT
             COALESCE(SUM(COALESCE(br.branch_count, 0)) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL')), 0)::int AS active_branches,
             COALESCE(SUM(COALESCE(p.member_limit, 0)), 0)::int AS total_members_cap,
             COALESCE(SUM(COALESCE(p.staff_limit, 0)), 0)::int AS total_staff_cap,
             COALESCE(SUM(COALESCE(p.storage_limit_bytes, 0)), 0)::bigint::text AS storage_quota_bytes,
             COALESCE(SUM(COALESCE(p.sms_credits, 0)), 0)::int AS sms_cap,
             COALESCE(SUM(COALESCE(p.whatsapp_credits, 0)), 0)::int AS whatsapp_cap
           ${joinsClause}
           WHERE ${whereClause}`,
          baseParams,
        ) as Promise<Array<Record<string, unknown>>>,

        ds.query(
          `SELECT
             TO_CHAR(DATE_TRUNC('day', al.occurred_at), 'YYYY-MM-DD') AS period,
             count(*)::int AS api_calls,
             count(*) FILTER (
               WHERE UPPER(al.operation) LIKE '%SMS%'
                  OR UPPER(al.operation) LIKE '%WHATSAPP%'
                  OR UPPER(al.operation) LIKE '%NOTIF%'
             )::int AS messaging_count
           FROM public.audit_logs al
           WHERE ($1::uuid IS NULL OR al.library_id = $1::uuid)
             AND ($2::timestamptz IS NULL OR al.occurred_at >= $2::timestamptz)
             AND ($3::timestamptz IS NULL OR al.occurred_at <= $3::timestamptz)
           GROUP BY DATE_TRUNC('day', al.occurred_at)
           ORDER BY DATE_TRUNC('day', al.occurred_at) ASC
           LIMIT 30`,
          [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
        ) as Promise<Array<{ period?: string; api_calls?: number; messaging_count?: number }>>,

        ds.query(`SELECT count(*)::int AS total_count ${joinsClause} WHERE ${whereClause}`, baseParams) as Promise<
          Array<{ total_count?: number }>
        >,

        ds.query(
          `SELECT
             l.id::text AS id,
             l.code,
             l.name,
             COALESCE(br.primary_branch_name, NULLIF(BTRIM(l.city), ''), 'HQ') AS branch_name,
             l.owner_name,
             l.contact_email,
             l.status,
             COALESCE(p.name, 'Standard') AS plan_name,
             COALESCE(p.member_limit, 0)::int AS member_limit,
             COALESCE(p.staff_limit, 0)::int AS staff_limit,
             COALESCE(p.storage_limit_bytes, 0)::bigint::text AS storage_limit_bytes,
             COALESCE(p.sms_credits, 0)::int AS sms_credits,
             COALESCE(p.whatsapp_credits, 0)::int AS whatsapp_credits,
             COALESCE(inv.payment_status, 'PENDING') AS payment_status,
             COALESCE(act.api_calls, 0)::int AS api_calls,
             COALESCE(act.last_event_at, l.updated_at) AS last_active_at
           ${joinsClause}
           WHERE ${whereClause}
           ORDER BY ${sortExpr} ${sortDir}, l.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...baseParams, limit, offset],
        ) as Promise<Array<Record<string, unknown>>>,

        ds.query(
          `SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 200`,
        ) as Promise<Array<{ id: string; name: string }>>,

        ds.query(
          `SELECT id::text AS id, name FROM public.branches WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 200`,
        ) as Promise<Array<{ id: string; name: string }>>,

        ds.query(
          `SELECT DISTINCT COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS id,
                  COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS name
           FROM public.libraries WHERE deleted_at IS NULL AND NULLIF(BTRIM(COALESCE(owner_name, name)), '') IS NOT NULL
           ORDER BY name ASC LIMIT 200`,
        ) as Promise<Array<{ id: string; name: string }>>,

        ds.query(
          `SELECT name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 100`,
        ) as Promise<Array<{ name: string }>>,
      ]);

      const k = kpiRows[0] ?? {};
      const storageUsedGb = Number((raw.databaseBytes / (1024 * 1024 * 1024)).toFixed(3));
      const storageQuotaBytes = Number(k.storage_quota_bytes ?? 0);
      const storageQuotaGb = storageQuotaBytes > 0 ? Number((storageQuotaBytes / (1024 * 1024 * 1024)).toFixed(2)) : 100;
      const activeBranches = Number(k.active_branches ?? 0);
      const apiQuotaLimit = Math.max(1000, raw.totalApiCalls30d);

      return {
        raw,
        kpis: {
          totalMembers: Number(k.total_members_cap ?? 0),
          totalStaff: Number(k.total_staff_cap ?? 0),
          activeBranches,
          storageUsedGb,
          storageQuotaGb,
          apiCallsCount: raw.totalApiCalls30d,
          smsConsumed: Number(k.sms_cap ?? 0),
          whatsappConsumed: Number(k.whatsapp_cap ?? 0),
          consumptionBreakdown: [
            {
              label: 'PostgreSQL Storage',
              used: storageUsedGb,
              limit: storageQuotaGb,
              unit: 'GB',
              percentage: storageQuotaGb > 0 ? Math.min(100, Math.round((storageUsedGb / storageQuotaGb) * 1000) / 10) : 0,
            },
            {
              label: 'API & Audit Events',
              used: raw.totalApiCalls30d,
              limit: apiQuotaLimit,
              unit: 'calls',
              percentage: Math.min(100, Math.round((raw.totalApiCalls30d / apiQuotaLimit) * 1000) / 10),
            },
          ],
        },
        usageTrends: trendRows.map((t) => ({
          period: String(t.period ?? ''),
          apiCalls: Number(t.api_calls ?? 0),
          storageGb: storageUsedGb,
          messagingCount: Number(t.messaging_count ?? 0),
        })),
        items: itemRows.map((row) => ({
          id: String(row.id),
          libraryCode: String(row.code ?? ''),
          libraryName: String(row.name ?? 'Unnamed Library'),
          branchName: row.branch_name ? String(row.branch_name) : row.city ? String(row.city) : 'HQ',
          plan: String(row.plan_name ?? 'Standard'),
          status: normalizeUsageStatus(row.status as string | null),
          paymentStatus: normalizeUsagePaymentStatus(row.payment_status as string | null),
          adminName: String(row.owner_name ?? 'Platform Owner'),
          adminEmail: String(row.contact_email ?? ''),
          membersCount: Number(row.member_limit ?? 0),
          staffCount: Number(row.staff_limit ?? 0),
          storageMb: Math.round(Number(row.storage_limit_bytes ?? 0) / (1024 * 1024)),
          apiCalls: Number(row.api_calls ?? 0),
          smsCount: Number(row.sms_credits ?? 0),
          whatsappCount: Number(row.whatsapp_credits ?? 0),
          lastActiveDate: row.last_active_at ? new Date(String(row.last_active_at)).toISOString() : new Date().toISOString(),
        })),
        totalCount: Number(countRows[0]?.total_count ?? 0),
        page,
        limit,
        filterOptions: {
          libraries: libOptRows.map((l) => ({ id: l.id, name: l.name })),
          branches: branchOptRows.map((b) => ({ id: b.id, name: b.name })),
          plans: planOptRows.map((p) => p.name),
          statuses: ['ACTIVE', 'PROVISIONING', 'SUSPENDED', 'DORMANT'],
          paymentStatuses: ['PAID', 'PENDING', 'OVERDUE'],
          admins: adminOptRows.map((a) => ({ id: a.id, name: a.name })),
        },
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminAnalyticsUsageReportsInternalException) {
        throw error;
      }
      throw new SuperadminAnalyticsUsageReportsInternalException(
        'Failed to load usage analytics overview from PostgreSQL',
      );
    }
  }

  /**
   * Persists append-only audit log and transactional outbox event on usage analytics export.
   */
  async recordExportAudit(input: {
    readonly actorId: string;
    readonly libraryId?: string;
    readonly format: string;
    readonly recordCount: number;
  }): Promise<void> {
    if (!this.dataSource || !this.dataSource.isInitialized || typeof this.dataSource.transaction !== 'function') {
      return;
    }

    const auditId = randomUUID();
    const outboxId = randomUUID();
    const eventId = randomUUID();
    const requestId = randomUUID();
    const aggregateId = UUID_V4_REGEX.test(input.libraryId ?? '') ? input.libraryId! : requestId;
    const candidateActorId = UUID_V4_REGEX.test(input.actorId) ? input.actorId.toLowerCase() : null;
    const candidateLibraryId = UUID_V4_REGEX.test(input.libraryId ?? '') ? input.libraryId!.toLowerCase() : null;

    try {
      await this.dataSource.transaction('READ COMMITTED', async (manager) => {
        const actorRows = candidateActorId
          ? ((await manager.query(
              `SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
              [candidateActorId],
            )) as Array<{ id: string }>)
          : [];
        const verifiedActorId = actorRows[0]?.id ?? null;

        await manager.query(
          `INSERT INTO public.audit_logs (
             id, actor_id, operation, occurred_at, outcome, resource_type, resource_id, request_id, reason, library_id
           )
           VALUES ($1, $2, 'ANALYTICS_USAGE_REPORT_EXPORTED', CURRENT_TIMESTAMP, 'SUCCESS', 'analytics_usage_report', $3, $4, $5, $6)`,
          [
            auditId,
            verifiedActorId,
            input.format,
            requestId,
            `Exported ${input.recordCount} usage analytics records (${input.format})`,
            candidateLibraryId,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES ($1, $2, 'analytics.usage_report.exported', $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [
            outboxId,
            eventId,
            aggregateId,
            JSON.stringify({
              actorId: verifiedActorId ?? input.actorId,
              libraryId: candidateLibraryId,
              format: input.format,
              recordCount: input.recordCount,
              exportedAt: new Date().toISOString(),
            }),
          ],
        );
      });
    } catch (error: unknown) {
      throw new SuperadminAnalyticsUsageReportsInternalException(
        error instanceof Error ? `Failed to record usage export audit: ${error.message}` : 'Failed to record usage export audit',
      );
    }
  }
}
