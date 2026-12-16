// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin platform analytics reports.
// FLOW: SuperadminAnalyticsPlatformReportsService -> SuperadminAnalyticsPlatformReportsReadRepository -> PostgreSQL (libraries)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-constants/superadmin-analytics-platform-reports-constants.js';
import { SuperadminAnalyticsPlatformReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.js';

import type { DataSource } from 'typeorm';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface PlatformLibraryLifecycleFilter {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly adminId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly status?: string;
  readonly plan?: string;
  readonly paymentStatus?: string;
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
}

export interface PlatformLibraryLifecycleCounts {
  readonly activeCount: number;
  readonly churnedCount: number;
  readonly totalCount: number;
}

export interface PlatformOverviewAggregateResult {
  readonly counts: PlatformLibraryLifecycleCounts;
  readonly kpis: {
    readonly totalLibraries: number;
    readonly totalBranches: number;
    readonly activeAccounts: number;
    readonly activeAccountsRate: number;
    readonly growthRate: number;
    readonly accountCreations: number;
    readonly accountCancellations: number;
    readonly churnRate: number;
  };
  readonly growthTimeline: Array<{
    readonly period: string;
    readonly newLibraries: number;
    readonly newBranches: number;
    readonly activeTotal: number;
  }>;
  readonly statusDistribution: Array<{
    readonly status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'CHURNED';
    readonly count: number;
    readonly percentage: number;
  }>;
  readonly items: Array<{
    readonly id: string;
    readonly libraryName: string;
    readonly libraryCode: string;
    readonly branchCount: number;
    readonly city: string;
    readonly state: string;
    readonly adminName: string;
    readonly adminEmail: string;
    readonly plan: string;
    readonly status: 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'CHURNED';
    readonly paymentStatus: 'PAID' | 'PENDING' | 'FAILED' | 'OVERDUE';
    readonly createdDate: string;
    readonly lastActiveDate: string;
  }>;
  readonly totalCount: number;
  readonly filterOptions: {
    readonly libraries: Array<{ readonly id: string; readonly name: string }>;
    readonly branches: Array<{ readonly id: string; readonly name: string }>;
    readonly plans: string[];
    readonly statuses: Array<'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'CHURNED'>;
    readonly paymentStatuses: Array<'PAID' | 'PENDING' | 'FAILED' | 'OVERDUE'>;
    readonly admins: Array<{ readonly id: string; readonly name: string }>;
  };
}

interface LibraryLifecycleRow {
  readonly active_cnt?: number;
  readonly churned_cnt?: number;
  readonly total_cnt?: number;
  readonly total_branches?: number;
}

interface PlatformGrowthRow {
  readonly period?: string | null;
  readonly new_libraries?: number | string | null;
  readonly new_branches?: number | string | null;
  readonly active_total?: number | string | null;
}

interface PlatformStatusRow {
  readonly status_group?: string | null;
  readonly cnt?: number | string | null;
}

interface PlatformLibraryItemRow {
  readonly id: string;
  readonly name?: string | null;
  readonly code?: string | null;
  readonly city?: string | null;
  readonly state?: string | null;
  readonly owner_name?: string | null;
  readonly contact_email?: string | null;
  readonly plan_name?: string | null;
  readonly branch_count?: number | string | null;
  readonly branch_limit?: number | string | null;
  readonly status?: string | null;
  readonly payment_status?: string | null;
  readonly created_at?: string | Date | null;
  readonly updated_at?: string | Date | null;
}

interface CountRow {
  readonly total_count?: number | string | null;
}

interface IdNameRow {
  readonly id: string;
  readonly name: string;
}

interface NameRow {
  readonly name: string;
}

const SORT_COLUMN_MAP: Record<string, string> = {
  createdDate: 'l.created_at',
  lastActiveDate: 'l.updated_at',
  libraryName: 'l.name',
  libraryCode: 'l.code',
  status: 'l.status',
};

function normalizeAccountStatus(raw?: string | null): 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'CHURNED' {
  const upper = String(raw ?? 'INACTIVE').toUpperCase();
  if (upper === 'ACTIVE' || upper === 'TRIAL') return 'ACTIVE';
  if (upper === 'SUSPENDED') return 'SUSPENDED';
  if (upper === 'CHURNED' || upper === 'ARCHIVED') return 'CHURNED';
  return 'INACTIVE';
}

function normalizePaymentStatus(raw?: string | null): 'PAID' | 'PENDING' | 'FAILED' | 'OVERDUE' {
  const upper = String(raw ?? 'PENDING').toUpperCase();
  if (upper === 'PAID' || upper === 'FAILED' || upper === 'OVERDUE') return upper;
  return 'PENDING';
}

/**
 * Parameterized PostgreSQL read repository for superadmin platform lifecycle analytics.
 * Intent: Aggregate active, churned, and total non-deleted libraries plus growth/status distributions and paginated rows from MASTER_DB.
 * Edge Cases: Propagates DB errors via SuperadminAnalyticsPlatformReportsInternalException; never conceals SQL failures.
 * Side Effects: Read-only SELECT aggregation.
 * AI Notes: Never returns ORM entities outside the repository layer (Rule 89).
 */
@Injectable()
export class SuperadminAnalyticsPlatformReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for platform analytics.',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Counts active, churned, and total non-deleted libraries with optional filters.
   * @param filter - Optional libraryId UUID and ISO-8601 date range bounds.
   * @returns Promise resolving to activeCount, churnedCount, and totalCount.
   * @throws SuperadminAnalyticsPlatformReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getLibraryLifecycleCounts(
    filter: PlatformLibraryLifecycleFilter = {},
  ): Promise<PlatformLibraryLifecycleCounts> {
    const ds = this.assertReady();

    try {
      const [libs] = (await ds.query(
        `SELECT count(*) FILTER (WHERE UPPER(status) IN ('ACTIVE', 'TRIAL'))::int AS active_cnt,
                count(*) FILTER (WHERE UPPER(status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                count(*)::int AS total_cnt
         FROM public.libraries
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as LibraryLifecycleRow[];

      return {
        activeCount: Number(libs?.active_cnt ?? 0),
        churnedCount: Number(libs?.churned_cnt ?? 0),
        totalCount: Number(libs?.total_cnt ?? 0),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to aggregate platform library lifecycle counts from PostgreSQL.',
      );
    }
  }

  /**
   * @description Fetches complete platform KPIs, growth timeline, status distribution, filter options, and paginated libraries.
   */
  async getPlatformOverviewData(filter: PlatformLibraryLifecycleFilter = {}): Promise<PlatformOverviewAggregateResult> {
    const ds = this.assertReady();
    const page = Math.max(1, Number(filter.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filter.limit ?? 10)));
    const offset = (page - 1) * limit;
    const sortExpr = SORT_COLUMN_MAP[filter.sortBy ?? 'createdDate'] ?? SORT_COLUMN_MAP.createdDate;
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const searchPattern = filter.searchQuery?.trim() ? `%${filter.searchQuery.trim()}%` : null;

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

    const whereClause = `
      l.deleted_at IS NULL
      AND ($1::uuid IS NULL OR l.id = $1::uuid)
      AND ($2::timestamptz IS NULL OR l.created_at >= $2::timestamptz)
      AND ($3::timestamptz IS NULL OR l.created_at <= $3::timestamptz)
      AND (
        $4::text IS NULL
        OR (UPPER($4::text) = 'ACTIVE' AND UPPER(l.status) IN ('ACTIVE', 'TRIAL'))
        OR (UPPER($4::text) = 'SUSPENDED' AND UPPER(l.status) = 'SUSPENDED')
        OR (UPPER($4::text) = 'CHURNED' AND UPPER(l.status) IN ('CHURNED', 'ARCHIVED'))
        OR (UPPER($4::text) = 'INACTIVE' AND UPPER(l.status) NOT IN ('ACTIVE', 'TRIAL', 'SUSPENDED', 'CHURNED', 'ARCHIVED'))
        OR UPPER(l.status) = UPPER($4::text)
      )
      AND ($5::text IS NULL OR COALESCE(p.name, 'Standard') = $5::text)
      AND ($6::text IS NULL OR UPPER(COALESCE(inv.payment_status, 'PENDING')) = UPPER($6::text))
      AND (
        $7::text IS NULL
        OR l.name ILIKE $7::text
        OR l.code ILIKE $7::text
        OR COALESCE(l.city, '') ILIKE $7::text
        OR COALESCE(l.contact_email, '') ILIKE $7::text
      )
      AND ($8::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $8::text)
      AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.city), ''), 'Default') = $9::text)
    `;

    const joinsClause = `
      FROM public.libraries l
      LEFT JOIN LATERAL (
        SELECT count(*)::int AS branch_count
        FROM public.branches b
        WHERE b.library_id = l.id AND b.deleted_at IS NULL
      ) br ON true
      LEFT JOIN LATERAL (
        SELECT s.plan_id
        FROM public.superadmin_saas_subscriptions s
        WHERE s.library_id = l.id AND s.deleted_at IS NULL
        ORDER BY s.created_at DESC
        LIMIT 1
      ) sub ON true
      LEFT JOIN public.superadmin_saas_plans p ON p.id = sub.plan_id AND p.deleted_at IS NULL
      LEFT JOIN LATERAL (
        SELECT i.payment_status
        FROM public.superadmin_billing_invoices i
        WHERE i.library_id = l.id AND i.deleted_at IS NULL
        ORDER BY i.created_at DESC
        LIMIT 1
      ) inv ON true
    `;

    try {
      const [countSummaryRows, growthRows, statusRows, totalCountRows, itemRows, libOptRows, branchOptRows, adminOptRows, planOptRows] = await Promise.all([
        ds.query(
          `SELECT count(*) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL'))::int AS active_cnt,
                  count(*) FILTER (WHERE UPPER(l.status) IN ('SUSPENDED', 'ARCHIVED', 'CHURNED'))::int AS churned_cnt,
                  count(*)::int AS total_cnt,
                  COALESCE(SUM(COALESCE(br.branch_count, 0)), 0)::int AS total_branches
           ${joinsClause}
           WHERE ${whereClause}`,
          baseParams,
        ) as Promise<LibraryLifecycleRow[]>,

        ds.query(
          `SELECT TO_CHAR(DATE_TRUNC('month', l.created_at), 'YYYY-MM') AS period,
                  count(*)::int AS new_libraries,
                  COALESCE(SUM(COALESCE(br.branch_count, 0)), 0)::int AS new_branches,
                  count(*) FILTER (WHERE UPPER(l.status) IN ('ACTIVE', 'TRIAL'))::int AS active_total
           ${joinsClause}
           WHERE ${whereClause}
           GROUP BY DATE_TRUNC('month', l.created_at)
           ORDER BY DATE_TRUNC('month', l.created_at) ASC`,
          baseParams,
        ) as Promise<PlatformGrowthRow[]>,

        ds.query(
          `SELECT
             CASE
               WHEN UPPER(l.status) IN ('ACTIVE', 'TRIAL') THEN 'ACTIVE'
               WHEN UPPER(l.status) = 'SUSPENDED' THEN 'SUSPENDED'
               WHEN UPPER(l.status) IN ('CHURNED', 'ARCHIVED') THEN 'CHURNED'
               ELSE 'INACTIVE'
             END AS status_group,
             count(*)::int AS cnt
           ${joinsClause}
           WHERE ${whereClause}
           GROUP BY 1`,
          baseParams,
        ) as Promise<PlatformStatusRow[]>,

        ds.query(
          `SELECT count(*)::int AS total_count ${joinsClause} WHERE ${whereClause}`,
          baseParams,
        ) as Promise<CountRow[]>,

        ds.query(
          `SELECT
             l.id::text AS id,
             l.name,
             l.code,
             l.city,
             l.state,
             l.owner_name,
             l.contact_email,
             COALESCE(p.name, 'Standard') AS plan_name,
             COALESCE(br.branch_count, 0) AS branch_count,
             COALESCE(p.branch_limit, 1) AS branch_limit,
             l.status,
             COALESCE(inv.payment_status, 'PENDING') AS payment_status,
             l.created_at,
             l.updated_at
           ${joinsClause}
           WHERE ${whereClause}
           ORDER BY ${sortExpr} ${sortDir}, l.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...baseParams, limit, offset],
        ) as Promise<PlatformLibraryItemRow[]>,

        ds.query(
          `SELECT id::text AS id, name FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT DISTINCT NULLIF(BTRIM(city), '') AS id, NULLIF(BTRIM(city), '') AS name
           FROM public.libraries
           WHERE deleted_at IS NULL AND NULLIF(BTRIM(city), '') IS NOT NULL
           ORDER BY name ASC LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT DISTINCT
             COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS id,
             COALESCE(NULLIF(BTRIM(owner_name), ''), name) AS name
           FROM public.libraries
           WHERE deleted_at IS NULL AND NULLIF(BTRIM(COALESCE(owner_name, name)), '') IS NOT NULL
           ORDER BY name ASC LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT name FROM public.superadmin_saas_plans WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 100`,
        ) as Promise<NameRow[]>,
      ]);

      const summary = countSummaryRows[0] ?? {};
      const activeCount = Number(summary.active_cnt ?? 0);
      const churnedCount = Number(summary.churned_cnt ?? 0);
      const totalLibraries = Number(summary.total_cnt ?? 0);
      const churnRate = totalLibraries > 0 ? Number(((churnedCount / totalLibraries) * 100).toFixed(1)) : 0;
      const activeAccountsRate = totalLibraries > 0 ? Number(((activeCount / totalLibraries) * 100).toFixed(1)) : 0;

      const statusDistribution = statusRows.map((s) => {
        const cnt = Number(s.cnt ?? 0);
        return {
          status: normalizeAccountStatus(s.status_group),
          count: cnt,
          percentage: totalLibraries > 0 ? Math.round((cnt / totalLibraries) * 1000) / 10 : 0,
        };
      });

      return {
        counts: {
          activeCount,
          churnedCount,
          totalCount: totalLibraries,
        },
        kpis: {
          totalLibraries,
          totalBranches: Number(summary.total_branches ?? totalLibraries),
          activeAccounts: activeCount,
          activeAccountsRate,
          growthRate: totalLibraries > 0 ? Number((100 - churnRate).toFixed(1)) : 0,
          accountCreations: totalLibraries,
          accountCancellations: churnedCount,
          churnRate,
        },
        growthTimeline: growthRows.map((g) => ({
          period: String(g.period ?? ''),
          newLibraries: Number(g.new_libraries ?? 0),
          newBranches: Number(g.new_branches ?? g.new_libraries ?? 0),
          activeTotal: Number(g.active_total ?? 0),
        })),
        statusDistribution,
        items: itemRows.map((row) => ({
          id: row.id,
          libraryName: row.name ?? 'Unnamed Library',
          libraryCode: row.code ?? '',
          branchCount: Number(row.branch_count ?? row.branch_limit ?? 0),
          city: row.city ?? '',
          state: row.state ?? '',
          adminName: row.owner_name ?? 'Platform Owner',
          adminEmail: row.contact_email ?? '',
          plan: row.plan_name ?? 'Standard',
          status: normalizeAccountStatus(row.status),
          paymentStatus: normalizePaymentStatus(row.payment_status),
          createdDate: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
          lastActiveDate: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
        })),
        totalCount: Number(totalCountRows[0]?.total_count ?? 0),
        filterOptions: {
          libraries: libOptRows.map((l) => ({ id: l.id, name: l.name })),
          branches: branchOptRows.map((b) => ({ id: b.id, name: b.name })),
          plans: planOptRows.map((p) => p.name),
          statuses: ['ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED'],
          paymentStatuses: ['PAID', 'PENDING', 'FAILED', 'OVERDUE'],
          admins: adminOptRows.map((a) => ({ id: a.id, name: a.name })),
        },
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsPlatformReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to load platform analytics overview from PostgreSQL.',
      );
    }
  }

  /**
   * @description Persists append-only audit log and transactional outbox event on platform analytics export.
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
           VALUES ($1, $2, 'ANALYTICS_PLATFORM_REPORT_EXPORTED', CURRENT_TIMESTAMP, 'SUCCESS', 'analytics_platform_report', $3, $4, $5, $6)`,
          [
            auditId,
            verifiedActorId,
            input.format,
            requestId,
            `Exported ${input.recordCount} platform analytics records (${input.format})`,
            candidateLibraryId,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES ($1, $2, 'analytics.platform_report.exported', $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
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
    } catch (err) {
      throw new SuperadminAnalyticsPlatformReportsInternalException(
        SUPERADMIN_ANALYTICS_PLATFORM_REPORTS_ERRORS.QUERY_FAILED,
        err instanceof Error ? `Failed to record platform export audit: ${err.message}` : 'Failed to record platform export audit.',
      );
    }
  }
}
