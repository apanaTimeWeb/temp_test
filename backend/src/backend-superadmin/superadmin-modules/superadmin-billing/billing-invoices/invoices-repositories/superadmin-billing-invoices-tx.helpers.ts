// RESPONSIBILITY: Transactional PostgreSQL write, audit/outbox emission, and paginated query helpers for billing-invoices.
// FLOW: SuperadminBillingInvoicesSearchRepository -> superadmin-billing-invoices-tx.helpers.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import type { DataSource } from 'typeorm';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';
import {
  SuperadminBillingInvoicesConflictException,
  SuperadminBillingInvoicesInternalException,
  SuperadminBillingInvoicesValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import {
  escapeLikePattern, mapFailurePolicyRow, mapInvoiceRow, type BillingFailurePolicyRow, type BillingInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-persistence.mapper.js';
import { applyPromoCodeInTx } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-promo.helper.js';
import {
  buildFailurePolicyParams, buildInvoiceWriteParams, FAILURE_POLICY_SELECT_COLUMNS,
  INVOICE_INSERT_COLUMNS_SQL, INVOICE_INSERT_VALUES_SQL, INVOICE_SELECT_COLUMNS, UUID_V4_REGEX,
  type InvoiceAuditOutboxMeta, type InvoiceListFilters, type QueryableManager,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import type {
  SuperadminBillingInvoiceRecord, SuperadminBillingInvoicesKpiSummary, SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

const INVOICE_UPSERT_SQL = `INSERT INTO public.superadmin_billing_invoices_records (${INVOICE_INSERT_COLUMNS_SQL})
VALUES (${INVOICE_INSERT_VALUES_SQL})
ON CONFLICT (id) DO UPDATE SET
  invoice_number = EXCLUDED.invoice_number, library_id = EXCLUDED.library_id, tenant = EXCLUDED.tenant,
  legal_name = EXCLUDED.legal_name, billing_address = EXCLUDED.billing_address, city_state_pin = EXCLUDED.city_state_pin,
  invoice_date = EXCLUDED.invoice_date, due_date = EXCLUDED.due_date, amount = EXCLUDED.amount,
  subtotal = EXCLUDED.subtotal, discount = EXCLUDED.discount, cgst = EXCLUDED.cgst, sgst = EXCLUDED.sgst,
  igst = EXCLUDED.igst, tax_type = EXCLUDED.tax_type, status = EXCLUDED.status, method = EXCLUDED.method,
  gateway = EXCLUDED.gateway, gst = EXCLUDED.gst, phone = EXCLUDED.phone, email = EXCLUDED.email,
  contact = EXCLUDED.contact, plan_name = EXCLUDED.plan_name, billing_cycle = EXCLUDED.billing_cycle,
  paid_amount = EXCLUDED.paid_amount, balance_due = EXCLUDED.balance_due, retry_count = EXCLUDED.retry_count,
  failure_reason = EXCLUDED.failure_reason, webhook_verified = EXCLUDED.webhook_verified,
  credit_note_id = EXCLUDED.credit_note_id, items = EXCLUDED.items, revision = EXCLUDED.revision,
  updated_at = NOW()
WHERE public.superadmin_billing_invoices_records.deleted_at IS NULL`;

const FAILURE_POLICY_UPSERT_SQL = `INSERT INTO public.superadmin_billing_failure_policies (
  id, max_retries, retry_interval_hours, grace_days_before_suspension,
  auto_suspend_on_final_failure, notify_whatsapp_on_failure, notify_email_on_failure, updated_at
)
VALUES ('default', $1, $2, $3, $4, $5, $6, NOW())
ON CONFLICT (id) DO UPDATE SET
  max_retries = EXCLUDED.max_retries, retry_interval_hours = EXCLUDED.retry_interval_hours,
  grace_days_before_suspension = EXCLUDED.grace_days_before_suspension,
  auto_suspend_on_final_failure = EXCLUDED.auto_suspend_on_final_failure,
  notify_whatsapp_on_failure = EXCLUDED.notify_whatsapp_on_failure,
  notify_email_on_failure = EXCLUDED.notify_email_on_failure, updated_at = NOW()
RETURNING ${FAILURE_POLICY_SELECT_COLUMNS}`;

export async function upsertInvoiceRecord(ds: DataSource, record: SuperadminBillingInvoiceRecord): Promise<void> {
  try {
    await ds.query(INVOICE_UPSERT_SQL, buildInvoiceWriteParams(record));
  } catch (error: unknown) {
    if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to persist billing invoice in PostgreSQL');
  }
}

export async function upsertFailurePolicy(
  ds: DataSource,
  policy: SuperadminPaymentFailurePolicy,
): Promise<SuperadminPaymentFailurePolicy> {
  try {
    const rows = (await ds.query(FAILURE_POLICY_UPSERT_SQL, buildFailurePolicyParams(policy))) as BillingFailurePolicyRow[];
    return rows[0] ? mapFailurePolicyRow(rows[0]) : policy;
  } catch (error: unknown) {
    if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to persist payment failure policy in PostgreSQL');
  }
}

export async function writeAuditAndOutboxWithManager(
  manager: QueryableManager,
  params: InvoiceAuditOutboxMeta,
): Promise<void> {
  const requestId = randomUUID();
  const eventId = randomUUID();
  const resolvedAggregateId = UUID_V4_REGEX.test(params.resourceId) ? params.resourceId : requestId;
  const rawLibraryId =
    typeof params.payload.libraryId === 'string' && UUID_V4_REGEX.test(params.payload.libraryId)
      ? params.payload.libraryId
      : null;
  const libRows = rawLibraryId
    ? ((await manager.query(
        `SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1`,
        [rawLibraryId],
      )) as Array<{ id?: string }>)
    : [];
  const libraryId = libRows.length > 0 ? rawLibraryId : null;
  const userRows = UUID_V4_REGEX.test(params.actorId)
    ? ((await manager.query(
        `SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
        [params.actorId],
      )) as Array<{ id?: string }>)
    : [];
  const resolvedActorId = userRows.length > 0 ? params.actorId : null;
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, new_value, library_id
     ) VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', $4, $5, $6, $7::jsonb, $8)`,
    [resolvedActorId, params.actorRole, params.operation, params.entityType, params.resourceId, requestId, JSON.stringify(params.payload), libraryId],
  );
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [eventId, params.operation, resolvedAggregateId, JSON.stringify({ ...params.payload, resourceId: params.resourceId })],
  );
}

export async function saveInvoiceWithAuditAndOutboxTx(
  ds: DataSource,
  params: Omit<InvoiceAuditOutboxMeta, 'resourceId'> & {
    record: SuperadminBillingInvoiceRecord;
    expectedRevision?: number;
  },
): Promise<SuperadminBillingInvoiceRecord> {
  let effectiveRecord = params.record;
  try {
    await ds.transaction(async (manager) => {
      if (typeof params.expectedRevision === 'number') {
        const updated = extractReturningRows<{ id?: string }>(await manager.query(
          `UPDATE public.superadmin_billing_invoices_records SET
             status = $2, method = $3, gateway = $4, paid_amount = $5, balance_due = $6,
             retry_count = $7, failure_reason = $8, webhook_verified = $9, credit_note_id = $10,
             revision = $11, updated_at = NOW()
           WHERE id = $1 AND deleted_at IS NULL AND revision = $12
           RETURNING id`,
          [
            effectiveRecord.id, effectiveRecord.status ?? 'Pending', effectiveRecord.method ?? 'UPI', effectiveRecord.gateway ?? null,
            Number(effectiveRecord.paidAmount ?? 0), Number(effectiveRecord.balanceDue ?? 0), Number(effectiveRecord.retryCount ?? 0),
            effectiveRecord.failureReason ?? null, Boolean(effectiveRecord.webhookVerified), effectiveRecord.creditNoteId ?? null,
            Number(effectiveRecord.revision ?? 0), params.expectedRevision,
          ],
        ));
        if (updated.length !== 1) {
          throw new SuperadminBillingInvoicesConflictException(
            `BILLING.INVOICES.REVISION_MISMATCH:expected=${params.expectedRevision}`,
          );
        }
      } else {
        const applied = await applyPromoCodeInTx(manager, effectiveRecord);
        if (applied) effectiveRecord = applied.record;
        await manager.query(
          `INSERT INTO public.superadmin_billing_invoices_records (${INVOICE_INSERT_COLUMNS_SQL}) VALUES (${INVOICE_INSERT_VALUES_SQL})`,
          buildInvoiceWriteParams(effectiveRecord),
        );
      }
      await writeAuditAndOutboxWithManager(manager, {
        actorId: params.actorId, actorRole: params.actorRole, operation: params.operation,
        entityType: params.entityType, resourceId: effectiveRecord.id,
        payload: { ...params.payload, amount: effectiveRecord.amount, discount: effectiveRecord.discount, ...(effectiveRecord.promoCode ? { promoCode: effectiveRecord.promoCode } : {}) },
      });
    });
    return effectiveRecord;
  } catch (error: unknown) {
    if (
      error instanceof SuperadminBillingInvoicesConflictException ||
      error instanceof SuperadminBillingInvoicesValidationException ||
      error instanceof SuperadminBillingInvoicesInternalException
    ) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to persist billing invoice atomically in PostgreSQL');
  }
}

export async function saveFailurePolicyWithAuditAndOutboxTx(
  ds: DataSource,
  params: InvoiceAuditOutboxMeta & { policy: SuperadminPaymentFailurePolicy },
): Promise<SuperadminPaymentFailurePolicy> {
  try {
    let saved = params.policy;
    await ds.transaction(async (manager) => {
      const rows = (await manager.query(FAILURE_POLICY_UPSERT_SQL, buildFailurePolicyParams(params.policy))) as BillingFailurePolicyRow[];
      if (rows[0]) saved = mapFailurePolicyRow(rows[0]);
      await writeAuditAndOutboxWithManager(manager, params);
    });
    return saved;
  } catch (error: unknown) {
    if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to persist payment failure policy atomically in PostgreSQL');
  }
}

export async function queryPaginatedInvoices(
  ds: DataSource,
  filters: InvoiceListFilters,
): Promise<{ items: readonly SuperadminBillingInvoiceRecord[]; total: number; page: number; limit: number }> {
  const searchPattern = filters.search?.trim() ? `%${escapeLikePattern(filters.search.trim())}%` : null;
  const status = filters.status && filters.status !== 'ALL' ? filters.status.trim() : null;
  const billingCycle = filters.billingCycle && filters.billingCycle !== 'ALL' ? filters.billingCycle.trim() : null;
  const gateway = filters.gateway && filters.gateway !== 'ALL' ? filters.gateway.trim() : null;
  const method = filters.method && filters.method !== 'ALL' ? filters.method.trim() : null;
  const offset = (filters.page - 1) * filters.limit;
  const whereSql = `deleted_at IS NULL AND ($1::text IS NULL OR id ILIKE $1::text ESCAPE '\\' OR invoice_number ILIKE $1::text ESCAPE '\\' OR tenant ILIKE $1::text ESCAPE '\\' OR gst ILIKE $1::text ESCAPE '\\' OR COALESCE(payment_reference, utr, '') ILIKE $1::text ESCAPE '\\') AND ($2::text IS NULL OR status = $2::text) AND ($3::text IS NULL OR billing_cycle = $3::text) AND ($4::text IS NULL OR gateway = $4::text) AND ($5::text IS NULL OR LOWER(method) = LOWER($5::text))`;
  try {
    const [countRows, itemRows] = await Promise.all([
      ds.query(`SELECT count(*)::int AS total FROM public.superadmin_billing_invoices_records WHERE ${whereSql}`, [searchPattern, status, billingCycle, gateway, method]) as Promise<Array<{ total?: number }>>,
      ds.query(`SELECT ${INVOICE_SELECT_COLUMNS} FROM public.superadmin_billing_invoices_records WHERE ${whereSql} ORDER BY updated_at DESC, id DESC LIMIT $6::int OFFSET $7::int`, [searchPattern, status, billingCycle, gateway, method, filters.limit, offset]) as Promise<BillingInvoiceRow[]>,
    ]);
    return { items: itemRows.map((r) => mapInvoiceRow(r)), total: Number(countRows[0]?.total ?? 0), page: filters.page, limit: filters.limit };
  } catch (error: unknown) {
    if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to query paginated billing invoices from PostgreSQL');
  }
}

export async function computeInvoicesSummarySql(ds: DataSource): Promise<SuperadminBillingInvoicesKpiSummary> {
  try {
    const rows = (await ds.query(`
      SELECT
        COUNT(*)::int AS total_invoices,
        COUNT(*) FILTER (WHERE status = 'Paid')::int AS paid_count,
        COUNT(*) FILTER (WHERE status = 'Overdue')::int AS overdue_count,
        COUNT(*) FILTER (WHERE status = 'Pending')::int AS pending_count,
        COUNT(*) FILTER (WHERE status = 'Partially Paid')::int AS partially_paid_count,
        COUNT(*) FILTER (WHERE status = 'Failed')::int AS failed_count,
        COUNT(*) FILTER (WHERE status = 'Refunded')::int AS refunded_count,
        COALESCE(SUM(amount), 0)::numeric(18,2)::text AS total_billed_amount,
        COALESCE(SUM(paid_amount), 0)::numeric(18,2)::text AS total_collected_amount,
        COALESCE(SUM(balance_due), 0)::numeric(18,2)::text AS total_outstanding_amount,
        COALESCE(SUM(balance_due) FILTER (WHERE status IN ('Overdue', 'Failed')), 0)::numeric(18,2)::text AS overdue_amount,
        COALESCE(SUM(balance_due) FILTER (WHERE status = 'Pending'), 0)::numeric(18,2)::text AS pending_amount,
        COALESCE(SUM(cgst + sgst + igst), 0)::numeric(18,2)::text AS total_tax_amount
      FROM public.superadmin_billing_invoices_records
      WHERE deleted_at IS NULL
    `)) as Array<Record<string, string | number>>;
    const r = rows[0] ?? {};
    return Object.freeze({
      totalInvoices: Number(r.total_invoices ?? 0),
      paidCount: Number(r.paid_count ?? 0),
      overdueCount: Number(r.overdue_count ?? 0),
      pendingCount: Number(r.pending_count ?? 0),
      partiallyPaidCount: Number(r.partially_paid_count ?? 0),
      failedCount: Number(r.failed_count ?? 0),
      refundedCount: Number(r.refunded_count ?? 0),
      totalBilledAmount: Number(r.total_billed_amount ?? 0),
      totalCollectedAmount: Number(r.total_collected_amount ?? 0),
      totalOutstandingAmount: Number(r.total_outstanding_amount ?? 0),
      overdueAmount: Number(r.overdue_amount ?? 0),
      pendingAmount: Number(r.pending_amount ?? 0),
      totalTaxAmount: Number(r.total_tax_amount ?? 0),
    });
  } catch (error: unknown) {
    if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
    throw new SuperadminBillingInvoicesInternalException('Failed to compute billing invoices summary from PostgreSQL');
  }
}
