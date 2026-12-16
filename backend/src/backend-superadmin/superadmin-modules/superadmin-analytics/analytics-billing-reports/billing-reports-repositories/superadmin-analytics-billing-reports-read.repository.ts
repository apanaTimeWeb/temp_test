// RESPONSIBILITY: Executes PostgreSQL read queries for superadmin billing analytics reports.
// FLOW: SuperadminAnalyticsBillingReportsService -> SuperadminAnalyticsBillingReportsReadRepository -> PostgreSQL (superadmin_billing_invoices)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-constants/superadmin-analytics-billing-reports-constants.js';
import { SuperadminAnalyticsBillingReportsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.js';

import type { DataSource } from 'typeorm';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export interface BillingInvoiceTotalsFilter {
  readonly libraryId?: string;
  readonly branchId?: string;
  readonly status?: string;
  readonly adminId?: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly paymentStatus?: string;
  readonly plan?: string;
  readonly searchQuery?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly sortBy?: string;
  readonly sortOrder?: 'asc' | 'desc';
}

export interface BillingInvoiceTotalsResult {
  readonly paidMinor: string;
  readonly totalMinor: string;
}

export interface BillingReportPlanWiseIncomeItem {
  readonly planName: string;
  readonly revenueMinor: number;
  readonly subscriberCount: number;
  readonly percentage: number;
}

export interface BillingReportTrendPoint {
  readonly period: string;
  readonly collectedMinor: number;
  readonly pendingMinor: number;
}

export interface BillingReportTableRecordItem {
  readonly id: string;
  readonly invoiceNumber: string;
  readonly libraryName: string;
  readonly branchName: string;
  readonly planName: string;
  readonly billingCycle: 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
  readonly amountMinor: number;
  readonly taxMinor: number;
  readonly paymentStatus: 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED' | 'OVERDUE';
  readonly paymentMethod: string;
  readonly transactionId: string;
  readonly invoiceDate: string;
  readonly dueDate: string;
  readonly paidAt: string | null;
}

export interface BillingReportOverviewAggregateResult {
  readonly totals: BillingInvoiceTotalsResult;
  readonly kpis: {
    readonly totalRevenueMinor: number;
    readonly mrrMinor: number;
    readonly yrrMinor: number;
    readonly pendingInvoicesCount: number;
    readonly pendingAmountMinor: number;
    readonly failedPaymentsCount: number;
    readonly failedAmountMinor: number;
    readonly refundsCount: number;
    readonly refundAmountMinor: number;
    readonly planWiseIncome: BillingReportPlanWiseIncomeItem[];
  };
  readonly revenueTrend: BillingReportTrendPoint[];
  readonly items: BillingReportTableRecordItem[];
  readonly totalCount: number;
  readonly filterOptions: {
    readonly libraries: Array<{ readonly id: string; readonly name: string }>;
    readonly branches: Array<{ readonly id: string; readonly name: string }>;
    readonly plans: string[];
    readonly paymentStatuses: Array<'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED' | 'OVERDUE'>;
    readonly admins: Array<{ readonly id: string; readonly name: string }>;
  };
}

interface InvoiceTotalsRow {
  readonly paid_minor?: string | null;
  readonly total_minor?: string | null;
}

interface DetailedKpiRow {
  readonly paid_minor?: string | null;
  readonly total_minor?: string | null;
  readonly pending_count?: number | string | null;
  readonly pending_minor?: string | null;
  readonly failed_count?: number | string | null;
  readonly failed_minor?: string | null;
  readonly refunds_count?: number | string | null;
  readonly refund_minor?: string | null;
}

interface PlanWiseRow {
  readonly plan_name?: string | null;
  readonly revenue_minor?: string | null;
  readonly subscriber_count?: number | string | null;
}

interface TrendRow {
  readonly period?: string | null;
  readonly collected_minor?: string | null;
  readonly pending_minor?: string | null;
}

interface InvoiceItemRow {
  readonly id: string;
  readonly invoice_number?: string | null;
  readonly library_name?: string | null;
  readonly billing_name?: string | null;
  readonly plan_name?: string | null;
  readonly billing_cycle?: string | null;
  readonly amount_minor?: string | null;
  readonly tax_minor?: string | null;
  readonly payment_status?: string | null;
  readonly payment_method?: string | null;
  readonly transaction_id?: string | null;
  readonly invoice_date?: string | Date | null;
  readonly due_date?: string | Date | null;
  readonly paid_at?: string | Date | null;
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
  invoiceDate: 'COALESCE(i.issued_at, i.created_at)',
  createdAt: 'i.created_at',
  amountMinor: 'i.amount_minor',
  paymentStatus: 'COALESCE(i.payment_status, \'PENDING\')',
  invoiceNumber: 'COALESCE(i.invoice_number, \'\')',
  libraryName: 'COALESCE(l.name, i.billing_name, \'\')',
};

/**
 * Parameterized PostgreSQL read repository for superadmin billing analytics.
 * Intent: Aggregate paid and total invoice minor units, trends, plan-wise breakdown, and paginated invoice records from MASTER_DB.
 * Edge Cases: Propagates PostgreSQL errors via SuperadminAnalyticsBillingReportsInternalException; never conceals SQL failures.
 * Side Effects: Read-only SELECT aggregation.
 * AI Notes: Uses actual schema columns on `superadmin_billing_invoices`, `libraries`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_payment_receipts`, and `superadmin_billing_credit_notes`.
 */
@Injectable()
export class SuperadminAnalyticsBillingReportsReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        'Database connection is not initialized for billing analytics.',
      );
    }
    return this.dataSource;
  }

  /**
   * @description Aggregates paid and total invoice minor units from `superadmin_billing_invoices`.
   * @param filter - Optional libraryId UUID and ISO-8601 date range bounds.
   * @returns Promise resolving to BIGINT-safe string totals `paidMinor` and `totalMinor`.
   * @throws SuperadminAnalyticsBillingReportsInternalException if DataSource is uninitialized or PostgreSQL query fails.
   */
  async getInvoiceTotals(filter: BillingInvoiceTotalsFilter = {}): Promise<BillingInvoiceTotalsResult> {
    const ds = this.assertReady();

    try {
      const [inv] = (await ds.query(
        `SELECT COALESCE(SUM(amount_minor) FILTER (WHERE UPPER(COALESCE(payment_status, '')) = 'PAID'), 0)::text AS paid_minor,
                COALESCE(SUM(amount_minor), 0)::text AS total_minor
         FROM public.superadmin_billing_invoices
         WHERE deleted_at IS NULL
           AND ($1::uuid IS NULL OR library_id = $1::uuid)
           AND ($2::timestamptz IS NULL OR created_at >= $2::timestamptz)
           AND ($3::timestamptz IS NULL OR created_at <= $3::timestamptz)`,
        [filter.libraryId ?? null, filter.startDate ?? null, filter.endDate ?? null],
      )) as InvoiceTotalsRow[];

      return {
        paidMinor: String(inv?.paid_minor ?? '0'),
        totalMinor: String(inv?.total_minor ?? '0'),
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to aggregate billing invoice totals from PostgreSQL.',
      );
    }
  }

  /**
   * @description Fetches complete KPI aggregates, revenue trend, plan-wise breakdown, filter options, and paginated invoices for the UI.
   */
  async getBillingOverviewData(filter: BillingInvoiceTotalsFilter = {}): Promise<BillingReportOverviewAggregateResult> {
    const ds = this.assertReady();
    const page = Math.max(1, Number(filter.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filter.limit ?? 10)));
    const offset = (page - 1) * limit;
    const sortExpr = SORT_COLUMN_MAP[filter.sortBy ?? 'invoiceDate'] ?? SORT_COLUMN_MAP.invoiceDate;
    const sortDir = filter.sortOrder === 'asc' ? 'ASC' : 'DESC';
    const searchPattern = filter.searchQuery?.trim() ? `%${filter.searchQuery.trim()}%` : null;

    const baseParams = [
      filter.libraryId ?? null,
      filter.startDate ?? null,
      filter.endDate ?? null,
      filter.paymentStatus ?? null,
      filter.plan ?? null,
      searchPattern,
      filter.branchId ?? null,
      filter.status ?? null,
      filter.adminId ?? null,
    ];

    const whereClause = `
      i.deleted_at IS NULL
      AND ($1::uuid IS NULL OR i.library_id = $1::uuid)
      AND ($2::timestamptz IS NULL OR i.created_at >= $2::timestamptz)
      AND ($3::timestamptz IS NULL OR i.created_at <= $3::timestamptz)
      AND ($4::text IS NULL OR UPPER(COALESCE(i.payment_status, 'PENDING')) = UPPER($4::text))
      AND ($5::text IS NULL OR COALESCE(p.name, 'Custom / Direct') = $5::text)
      AND (
        $6::text IS NULL
        OR COALESCE(i.invoice_number, '') ILIKE $6::text
        OR COALESCE(l.name, i.billing_name, '') ILIKE $6::text
        OR COALESCE(pr.provider_reference, '') ILIKE $6::text
      )
      AND ($7::text IS NULL OR COALESCE(NULLIF(BTRIM(i.billing_name), ''), 'Primary HQ') = $7::text)
      AND ($8::text IS NULL OR UPPER(COALESCE(l.status, 'ACTIVE')) = UPPER($8::text))
      AND ($9::text IS NULL OR COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) = $9::text)
    `;

    try {
      const [kpiRows, planRows, trendRows, countRows, itemRows, libRows, branchRows, adminRows, planOptRows] = await Promise.all([
        ds.query(
          `SELECT
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, '')) = 'PAID'), 0)::text AS paid_minor,
             COALESCE(SUM(i.amount_minor), 0)::text AS total_minor,
             COUNT(*) FILTER (WHERE UPPER(COALESCE(i.payment_status, 'PENDING')) IN ('PENDING', 'OVERDUE'))::int AS pending_count,
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, 'PENDING')) IN ('PENDING', 'OVERDUE')), 0)::text AS pending_minor,
             COUNT(*) FILTER (WHERE UPPER(COALESCE(i.payment_status, '')) = 'FAILED')::int AS failed_count,
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, '')) = 'FAILED'), 0)::text AS failed_minor,
             (SELECT COUNT(*)::int FROM public.superadmin_billing_credit_notes cn WHERE ($1::uuid IS NULL OR cn.library_id = $1::uuid) AND ($2::timestamptz IS NULL OR cn.created_at >= $2::timestamptz) AND ($3::timestamptz IS NULL OR cn.created_at <= $3::timestamptz)) AS refunds_count,
             (SELECT COALESCE(SUM(cn.amount_minor), 0)::text FROM public.superadmin_billing_credit_notes cn WHERE ($1::uuid IS NULL OR cn.library_id = $1::uuid) AND ($2::timestamptz IS NULL OR cn.created_at >= $2::timestamptz) AND ($3::timestamptz IS NULL OR cn.created_at <= $3::timestamptz)) AS refund_minor
           FROM public.superadmin_billing_invoices i
           LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           LEFT JOIN LATERAL (
             SELECT provider_reference
             FROM public.superadmin_billing_payment_receipts r
             WHERE r.invoice_id = i.id
             ORDER BY r.occurred_at DESC
             LIMIT 1
           ) pr ON true
           WHERE ${whereClause}`,
          baseParams,
        ) as Promise<DetailedKpiRow[]>,

        ds.query(
          `SELECT
             COALESCE(p.name, 'Custom / Direct') AS plan_name,
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, '')) = 'PAID'), 0)::text AS revenue_minor,
             COUNT(DISTINCT i.library_id)::int AS subscriber_count
           FROM public.superadmin_billing_invoices i
           LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           LEFT JOIN LATERAL (
             SELECT provider_reference
             FROM public.superadmin_billing_payment_receipts r
             WHERE r.invoice_id = i.id
             ORDER BY r.occurred_at DESC
             LIMIT 1
           ) pr ON true
           WHERE ${whereClause}
           GROUP BY COALESCE(p.name, 'Custom / Direct')
           ORDER BY SUM(i.amount_minor) DESC NULLS LAST`,
          baseParams,
        ) as Promise<PlanWiseRow[]>,

        ds.query(
          `SELECT
             TO_CHAR(DATE_TRUNC('month', i.created_at), 'YYYY-MM') AS period,
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, '')) = 'PAID'), 0)::text AS collected_minor,
             COALESCE(SUM(i.amount_minor) FILTER (WHERE UPPER(COALESCE(i.payment_status, 'PENDING')) <> 'PAID'), 0)::text AS pending_minor
           FROM public.superadmin_billing_invoices i
           LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           LEFT JOIN LATERAL (
             SELECT provider_reference
             FROM public.superadmin_billing_payment_receipts r
             WHERE r.invoice_id = i.id
             ORDER BY r.occurred_at DESC
             LIMIT 1
           ) pr ON true
           WHERE ${whereClause}
           GROUP BY DATE_TRUNC('month', i.created_at)
           ORDER BY DATE_TRUNC('month', i.created_at) ASC`,
          baseParams,
        ) as Promise<TrendRow[]>,

        ds.query(
          `SELECT COUNT(*)::int AS total_count
           FROM public.superadmin_billing_invoices i
           LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           LEFT JOIN LATERAL (
             SELECT provider_reference
             FROM public.superadmin_billing_payment_receipts r
             WHERE r.invoice_id = i.id
             ORDER BY r.occurred_at DESC
             LIMIT 1
           ) pr ON true
           WHERE ${whereClause}`,
          baseParams,
        ) as Promise<CountRow[]>,

        ds.query(
          `SELECT
             i.id,
             COALESCE(i.invoice_number, 'DRAFT-' || LEFT(i.id::text, 8)) AS invoice_number,
             COALESCE(l.name, i.billing_name, 'Platform Tenant') AS library_name,
             i.billing_name,
             COALESCE(p.name, 'Custom / Direct') AS plan_name,
             COALESCE(i.billing_cycle, 'MONTHLY') AS billing_cycle,
             i.amount_minor::text AS amount_minor,
             i.tax_minor::text AS tax_minor,
             UPPER(COALESCE(i.payment_status, 'PENDING')) AS payment_status,
             COALESCE(pr.payment_method, 'INVOICE') AS payment_method,
             COALESCE(pr.provider_reference, '') AS transaction_id,
             COALESCE(i.issued_at, i.created_at) AS invoice_date,
             COALESCE(i.due_date::text, TO_CHAR(i.created_at + INTERVAL '15 days', 'YYYY-MM-DD')) AS due_date,
             pr.occurred_at AS paid_at
           FROM public.superadmin_billing_invoices i
           LEFT JOIN public.libraries l ON l.id = i.library_id AND l.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_subscriptions s ON s.id = i.subscription_id AND s.deleted_at IS NULL
           LEFT JOIN public.superadmin_saas_plans p ON p.id = s.plan_id AND p.deleted_at IS NULL
           LEFT JOIN LATERAL (
             SELECT payment_method, provider_reference, occurred_at
             FROM public.superadmin_billing_payment_receipts r
             WHERE r.invoice_id = i.id
             ORDER BY r.occurred_at DESC
             LIMIT 1
           ) pr ON true
           WHERE ${whereClause}
           ORDER BY ${sortExpr} ${sortDir}, i.id DESC
           LIMIT $10::int OFFSET $11::int`,
          [...baseParams, limit, offset],
        ) as Promise<InvoiceItemRow[]>,

        ds.query(
          `SELECT id::text AS id, name
           FROM public.libraries
           WHERE deleted_at IS NULL
           ORDER BY name ASC
           LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT DISTINCT
             COALESCE(NULLIF(BTRIM(i.billing_name), ''), 'Primary HQ') AS id,
             COALESCE(NULLIF(BTRIM(i.billing_name), ''), 'Primary HQ') AS name
           FROM public.superadmin_billing_invoices i
           WHERE i.deleted_at IS NULL
           ORDER BY name ASC
           LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT DISTINCT
             COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) AS id,
             COALESCE(NULLIF(BTRIM(l.owner_name), ''), l.name) AS name
           FROM public.libraries l
           WHERE l.deleted_at IS NULL
             AND NULLIF(BTRIM(COALESCE(l.owner_name, l.name)), '') IS NOT NULL
           ORDER BY name ASC
           LIMIT 200`,
        ) as Promise<IdNameRow[]>,

        ds.query(
          `SELECT name
           FROM public.superadmin_saas_plans
           WHERE deleted_at IS NULL
           ORDER BY name ASC
           LIMIT 100`,
        ) as Promise<NameRow[]>,
      ]);

      const kpi = kpiRows[0] ?? {};
      const paidMinorStr = String(kpi.paid_minor ?? '0');
      const totalMinorStr = String(kpi.total_minor ?? '0');
      const paidNum = Number(paidMinorStr);
      const totalRevenueMinor = paidNum;

      const planWiseTotal = planRows.reduce((acc, r) => acc + Number(r.revenue_minor ?? 0), 0);
      const planWiseIncome: BillingReportPlanWiseIncomeItem[] = planRows.map((r) => {
        const rev = Number(r.revenue_minor ?? 0);
        return {
          planName: r.plan_name ?? 'Custom / Direct',
          revenueMinor: rev,
          subscriberCount: Number(r.subscriber_count ?? 0),
          percentage: planWiseTotal > 0 ? Math.round((rev / planWiseTotal) * 1000) / 10 : 0,
        };
      });

      const validStatuses = new Set(['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE']);
      const items: BillingReportTableRecordItem[] = itemRows.map((row) => {
        const rawStatus = String(row.payment_status ?? 'PENDING').toUpperCase();
        const paymentStatus = (validStatuses.has(rawStatus) ? rawStatus : 'PENDING') as BillingReportTableRecordItem['paymentStatus'];
        const rawCycle = String(row.billing_cycle ?? 'MONTHLY').toUpperCase();
        const billingCycle = (rawCycle === 'YEARLY'
          ? 'YEARLY'
          : rawCycle === 'QUARTERLY' || rawCycle === 'HALF_YEARLY'
            ? 'QUARTERLY'
            : 'MONTHLY') as BillingReportTableRecordItem['billingCycle'];

        return {
          id: row.id,
          invoiceNumber: row.invoice_number ?? `DRAFT-${row.id.slice(0, 8)}`,
          libraryName: row.library_name ?? 'Platform Tenant',
          branchName: row.billing_name ?? 'Primary HQ',
          planName: row.plan_name ?? 'Custom / Direct',
          billingCycle,
          amountMinor: Number(row.amount_minor ?? 0),
          taxMinor: Number(row.tax_minor ?? 0),
          paymentStatus,
          paymentMethod: row.payment_method ?? 'INVOICE',
          transactionId: row.transaction_id ?? '',
          invoiceDate: row.invoice_date ? new Date(row.invoice_date).toISOString() : new Date().toISOString(),
          dueDate: row.due_date ? String(row.due_date) : '',
          paidAt: row.paid_at ? new Date(row.paid_at).toISOString() : null,
        };
      });

      return {
        totals: {
          paidMinor: paidMinorStr,
          totalMinor: totalMinorStr,
        },
        kpis: {
          totalRevenueMinor,
          mrrMinor: paidNum,
          yrrMinor: paidNum * 12,
          pendingInvoicesCount: Number(kpi.pending_count ?? 0),
          pendingAmountMinor: Number(kpi.pending_minor ?? 0),
          failedPaymentsCount: Number(kpi.failed_count ?? 0),
          failedAmountMinor: Number(kpi.failed_minor ?? 0),
          refundsCount: Number(kpi.refunds_count ?? 0),
          refundAmountMinor: Number(kpi.refund_minor ?? 0),
          planWiseIncome,
        },
        revenueTrend: trendRows.map((t) => ({
          period: String(t.period ?? ''),
          collectedMinor: Number(t.collected_minor ?? 0),
          pendingMinor: Number(t.pending_minor ?? 0),
        })),
        items,
        totalCount: Number(countRows[0]?.total_count ?? 0),
        filterOptions: {
          libraries: libRows.map((l) => ({ id: l.id, name: l.name })),
          branches: branchRows.map((b) => ({ id: b.id, name: b.name })),
          plans: planOptRows.map((p) => p.name),
          paymentStatuses: ['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE'],
          admins: adminRows.map((a) => ({ id: a.id, name: a.name })),
        },
      };
    } catch (err) {
      if (err instanceof SuperadminAnalyticsBillingReportsInternalException) {
        throw err;
      }
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        'Failed to load billing analytics overview from PostgreSQL.',
      );
    }
  }

  /**
   * @description Persists an append-only audit log and transactional outbox event when a billing report is exported.
   */
  async recordExportAudit(input: {
    readonly actorId: string;
    readonly libraryId?: string;
    readonly format: string;
    readonly recordCount: number;
    readonly reason?: string;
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
           VALUES ($1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'analytics_billing_report', $4, $5, $6, $7)`,
          [
            auditId,
            verifiedActorId,
            'ANALYTICS_BILLING_REPORT_EXPORTED',
            input.format,
            requestId,
            input.reason ?? `Exported ${input.recordCount} billing analytics records (${input.format})`,
            candidateLibraryId,
          ],
        );

        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES ($1, $2, $3, $4, $5::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [
            outboxId,
            eventId,
            'analytics.billing_report.exported',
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
      throw new SuperadminAnalyticsBillingReportsInternalException(
        SUPERADMIN_ANALYTICS_BILLING_REPORTS_ERRORS.QUERY_FAILED,
        err instanceof Error ? `Failed to record billing report export audit: ${err.message}` : 'Failed to record billing report export audit.',
      );
    }
  }
}
