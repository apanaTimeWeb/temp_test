// RESPONSIBILITY: Persistence layer for billing-invoices (search): parameterized PostgreSQL access on superadmin_billing_invoices_records and superadmin_billing_failure_policies (no runtime DDL, fail-closed when DataSource unavailable unless explicitly seeded in offline test harness).
// FLOW: Services -> SuperadminBillingInvoicesSearchRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminBillingInvoicesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import type {
  SuperadminBillingInvoiceRecord,
  SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const INVOICE_SELECT_COLUMNS =
  'id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin, invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type, status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle, paid_amount, balance_due, retry_count, failure_reason, webhook_verified, credit_note_id, items, revision, updated_at';

const FAILURE_POLICY_SELECT_COLUMNS =
  'max_retries, retry_interval_hours, grace_days_before_suspension, auto_suspend_on_final_failure, notify_whatsapp_on_failure, notify_email_on_failure, updated_at';

interface BillingInvoiceRow {
  readonly id: string;
  readonly invoice_number: string;
  readonly library_id: string;
  readonly tenant: string;
  readonly legal_name: string | null;
  readonly billing_address: string | null;
  readonly city_state_pin: string | null;
  readonly invoice_date: string;
  readonly due_date: string | null;
  readonly amount: string | number;
  readonly subtotal: string | number;
  readonly discount: string | number;
  readonly cgst: string | number;
  readonly sgst: string | number;
  readonly igst: string | number;
  readonly tax_type: SuperadminBillingInvoiceRecord['taxType'];
  readonly status: SuperadminBillingInvoiceRecord['status'];
  readonly method: SuperadminBillingInvoiceRecord['method'];
  readonly gateway: SuperadminBillingInvoiceRecord['gateway'] | null;
  readonly gst: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly contact: string | null;
  readonly plan_name: string | null;
  readonly billing_cycle: SuperadminBillingInvoiceRecord['billingCycle'];
  readonly paid_amount: string | number;
  readonly balance_due: string | number;
  readonly retry_count: number;
  readonly failure_reason: string | null;
  readonly webhook_verified: boolean;
  readonly credit_note_id: string | null;
  readonly items: SuperadminBillingInvoiceRecord['items'] | string | null;
  readonly revision: number;
  readonly updated_at: Date | string;
}

interface BillingFailurePolicyRow {
  readonly max_retries: number;
  readonly retry_interval_hours: number;
  readonly grace_days_before_suspension: number;
  readonly auto_suspend_on_final_failure: boolean;
  readonly notify_whatsapp_on_failure: boolean;
  readonly notify_email_on_failure: boolean;
  readonly updated_at: Date | string;
}

function mapInvoiceRow(row: BillingInvoiceRow): SuperadminBillingInvoiceRecord {
  const parsedItems =
    typeof row.items === 'string'
      ? (JSON.parse(row.items) as SuperadminBillingInvoiceRecord['items'])
      : Array.isArray(row.items)
        ? row.items
        : [];
  return {
    id: row.id,
    invoiceNumber: row.invoice_number,
    libraryId: row.library_id,
    tenant: row.tenant,
    ...(row.legal_name != null ? { legalName: row.legal_name } : {}),
    ...(row.billing_address != null ? { billingAddress: row.billing_address } : {}),
    ...(row.city_state_pin != null ? { cityStatePin: row.city_state_pin } : {}),
    date: row.invoice_date,
    ...(row.due_date != null ? { dueDate: row.due_date } : {}),
    amount: Number(row.amount ?? 0),
    subtotal: Number(row.subtotal ?? 0),
    discount: Number(row.discount ?? 0),
    cgst: Number(row.cgst ?? 0),
    sgst: Number(row.sgst ?? 0),
    igst: Number(row.igst ?? 0),
    taxType: row.tax_type,
    status: row.status,
    method: row.method,
    ...(row.gateway != null ? { gateway: row.gateway } : {}),
    gst: row.gst,
    ...(row.phone != null ? { phone: row.phone } : {}),
    ...(row.email != null ? { email: row.email } : {}),
    ...(row.contact != null ? { contact: row.contact } : {}),
    ...(row.plan_name != null ? { planName: row.plan_name } : {}),
    billingCycle: row.billing_cycle,
    paidAmount: Number(row.paid_amount ?? 0),
    balanceDue: Number(row.balance_due ?? 0),
    retryCount: Number(row.retry_count ?? 0),
    ...(row.failure_reason != null ? { failureReason: row.failure_reason } : {}),
    webhookVerified: Boolean(row.webhook_verified),
    ...(row.credit_note_id != null ? { creditNoteId: row.credit_note_id } : {}),
    items: parsedItems,
    revision: Number(row.revision ?? 0),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapFailurePolicyRow(row: BillingFailurePolicyRow): SuperadminPaymentFailurePolicy {
  return {
    maxRetries: Number(row.max_retries ?? 3),
    retryIntervalHours: Number(row.retry_interval_hours ?? 24),
    graceDaysBeforeSuspension: Number(row.grace_days_before_suspension ?? 7),
    autoSuspendOnFinalFailure: Boolean(row.auto_suspend_on_final_failure),
    notifyWhatsappOnFailure: Boolean(row.notify_whatsapp_on_failure),
    notifyEmailOnFailure: Boolean(row.notify_email_on_failure),
    updatedAt:
      row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at ?? new Date().toISOString()),
  };
}

/**
 * Authoritative persistence repository for billing invoices and payment failure policies.
 */
@Injectable()
export class SuperadminBillingInvoicesSearchRepository {
  private readonly records = new Map<string, SuperadminBillingInvoiceRecord>();
  private seededForOfflineTest = false;
  private failurePolicy: SuperadminPaymentFailurePolicy = {
    maxRetries: 3,
    retryIntervalHours: 24,
    graceDaysBeforeSuspension: 7,
    autoSuspendOnFinalFailure: true,
    notifyWhatsappOnFailure: true,
    notifyEmailOnFailure: true,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDbOrTestHarness(): DataSource | null {
    if (this.dataSource) {
      if (!this.dataSource.isInitialized) {
        throw new SuperadminBillingInvoicesInternalException(
          'PostgreSQL DataSource is not initialized for billing invoices',
        );
      }
      return this.dataSource;
    }
    if (this.seededForOfflineTest) {
      return null;
    }
    throw new SuperadminBillingInvoicesInternalException(
      'PostgreSQL DataSource is required for billing invoices persistence',
    );
  }

  private async loadAllRecords(): Promise<readonly SuperadminBillingInvoiceRecord[]> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      return Array.from(this.records.values());
    }
    try {
      const rows = (await ds.query(
        `SELECT ${INVOICE_SELECT_COLUMNS} FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as BillingInvoiceRow[];
      return rows.map((r) => mapInvoiceRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to load billing invoices from PostgreSQL');
    }
  }

  /**
   * Test-harness-only seeder when constructed without a PostgreSQL DataSource.
   */
  seed(records: readonly SuperadminBillingInvoiceRecord[]): void {
    this.seededForOfflineTest = true;
    this.records.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
  }

  /**
   * Synchronous save for offline test harness only.
   */
  save(record: SuperadminBillingInvoiceRecord): void {
    if (!this.seededForOfflineTest) {
      throw new SuperadminBillingInvoicesInternalException('Synchronous save is only supported in offline test harness');
    }
    this.records.set(record.id, record);
  }

  /**
   * Persists an invoice record in PostgreSQL (or seeded test harness).
   */
  async saveAsync(record: SuperadminBillingInvoiceRecord): Promise<void> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      this.records.set(record.id, record);
      return;
    }
    try {
      await ds.query(
        `INSERT INTO public.superadmin_billing_invoices_records (
           id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin,
           invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type,
           status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle,
           paid_amount, balance_due, retry_count, failure_reason, webhook_verified, credit_note_id,
           items, revision, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11, $12, $13, $14, $15, $16,
           $17, $18, $19, $20, $21, $22, $23, $24, $25,
           $26, $27, $28, $29, $30, $31,
           $32::jsonb, $33, NOW()
         )
         ON CONFLICT (id) DO UPDATE SET
           invoice_number = EXCLUDED.invoice_number,
           library_id = EXCLUDED.library_id,
           tenant = EXCLUDED.tenant,
           legal_name = EXCLUDED.legal_name,
           billing_address = EXCLUDED.billing_address,
           city_state_pin = EXCLUDED.city_state_pin,
           invoice_date = EXCLUDED.invoice_date,
           due_date = EXCLUDED.due_date,
           amount = EXCLUDED.amount,
           subtotal = EXCLUDED.subtotal,
           discount = EXCLUDED.discount,
           cgst = EXCLUDED.cgst,
           sgst = EXCLUDED.sgst,
           igst = EXCLUDED.igst,
           tax_type = EXCLUDED.tax_type,
           status = EXCLUDED.status,
           method = EXCLUDED.method,
           gateway = EXCLUDED.gateway,
           gst = EXCLUDED.gst,
           phone = EXCLUDED.phone,
           email = EXCLUDED.email,
           contact = EXCLUDED.contact,
           plan_name = EXCLUDED.plan_name,
           billing_cycle = EXCLUDED.billing_cycle,
           paid_amount = EXCLUDED.paid_amount,
           balance_due = EXCLUDED.balance_due,
           retry_count = EXCLUDED.retry_count,
           failure_reason = EXCLUDED.failure_reason,
           webhook_verified = EXCLUDED.webhook_verified,
           credit_note_id = EXCLUDED.credit_note_id,
           items = EXCLUDED.items,
           revision = EXCLUDED.revision,
           updated_at = NOW()`,
        [
          record.id,
          record.invoiceNumber,
          record.libraryId ?? '',
          record.tenant ?? '',
          record.legalName ?? null,
          record.billingAddress ?? null,
          record.cityStatePin ?? null,
          record.date ?? '',
          record.dueDate ?? null,
          Number(record.amount ?? 0),
          Number(record.subtotal ?? 0),
          Number(record.discount ?? 0),
          Number(record.cgst ?? 0),
          Number(record.sgst ?? 0),
          Number(record.igst ?? 0),
          record.taxType ?? 'intra',
          record.status ?? 'Pending',
          record.method ?? 'UPI',
          record.gateway ?? null,
          record.gst ?? '',
          record.phone ?? null,
          record.email ?? null,
          record.contact ?? null,
          record.planName ?? null,
          record.billingCycle ?? 'Monthly',
          Number(record.paidAmount ?? 0),
          Number(record.balanceDue ?? 0),
          Number(record.retryCount ?? 0),
          record.failureReason ?? null,
          Boolean(record.webhookVerified),
          record.creditNoteId ?? null,
          JSON.stringify(record.items ?? []),
          Number(record.revision ?? 0),
        ],
      );
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to persist billing invoice in PostgreSQL');
    }
  }

  /**
   * Synchronous list for offline test harness only.
   */
  all(): readonly SuperadminBillingInvoiceRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * Returns all non-deleted billing invoice records.
   */
  async allAsync(): Promise<readonly SuperadminBillingInvoiceRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * Synchronous lookup for offline test harness only.
   */
  findByIdOrNumber(idOrNumber: string): SuperadminBillingInvoiceRecord | null {
    const direct = this.records.get(idOrNumber);
    if (direct) return direct;
    for (const inv of this.records.values()) {
      if (inv.invoiceNumber === idOrNumber) return inv;
    }
    return null;
  }

  /**
   * Finds a non-deleted invoice by UUID or invoice number.
   */
  async findByIdOrNumberAsync(idOrNumber: string): Promise<SuperadminBillingInvoiceRecord | null> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      return this.findByIdOrNumber(idOrNumber);
    }
    try {
      const rows = (await ds.query(
        `SELECT ${INVOICE_SELECT_COLUMNS} FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL AND (id = $1 OR invoice_number = $1) LIMIT 1`,
        [idOrNumber],
      )) as BillingInvoiceRow[];
      return rows[0] ? mapInvoiceRow(rows[0]) : null;
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to query billing invoice from PostgreSQL');
    }
  }

  /**
   * Synchronous policy getter for offline test harness only.
   */
  getFailurePolicy(): SuperadminPaymentFailurePolicy {
    return this.failurePolicy;
  }

  /** Indicates whether a live TypeORM DataSource is initialized on this repository. */
  hasInitializedDataSource(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  /**
   * Returns the platform payment failure policy from PostgreSQL (or seeded test harness).
   */
  async getFailurePolicyAsync(): Promise<SuperadminPaymentFailurePolicy> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      return this.failurePolicy;
    }
    try {
      const rows = (await ds.query(
        `SELECT ${FAILURE_POLICY_SELECT_COLUMNS} FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
      )) as BillingFailurePolicyRow[];
      return rows[0] ? mapFailurePolicyRow(rows[0]) : this.failurePolicy;
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to query payment failure policy from PostgreSQL');
    }
  }

  /**
   * Synchronous policy setter for offline test harness only.
   */
  saveFailurePolicy(policy: SuperadminPaymentFailurePolicy): SuperadminPaymentFailurePolicy {
    this.failurePolicy = policy;
    return this.failurePolicy;
  }

  /**
   * Persists the platform payment failure policy in PostgreSQL (or seeded test harness).
   */
  async saveFailurePolicyAsync(policy: SuperadminPaymentFailurePolicy): Promise<SuperadminPaymentFailurePolicy> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      this.failurePolicy = policy;
      return this.failurePolicy;
    }
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_billing_failure_policies (
           id, max_retries, retry_interval_hours, grace_days_before_suspension,
           auto_suspend_on_final_failure, notify_whatsapp_on_failure, notify_email_on_failure, updated_at
         )
         VALUES ('default', $1, $2, $3, $4, $5, $6, NOW())
         ON CONFLICT (id) DO UPDATE SET
           max_retries = EXCLUDED.max_retries,
           retry_interval_hours = EXCLUDED.retry_interval_hours,
           grace_days_before_suspension = EXCLUDED.grace_days_before_suspension,
           auto_suspend_on_final_failure = EXCLUDED.auto_suspend_on_final_failure,
           notify_whatsapp_on_failure = EXCLUDED.notify_whatsapp_on_failure,
           notify_email_on_failure = EXCLUDED.notify_email_on_failure,
           updated_at = NOW()
         RETURNING ${FAILURE_POLICY_SELECT_COLUMNS}`,
        [
          Number(policy.maxRetries ?? 3),
          Number(policy.retryIntervalHours ?? 24),
          Number(policy.graceDaysBeforeSuspension ?? 7),
          Boolean(policy.autoSuspendOnFinalFailure),
          Boolean(policy.notifyWhatsappOnFailure),
          Boolean(policy.notifyEmailOnFailure),
        ],
      )) as BillingFailurePolicyRow[];
      return rows[0] ? mapFailurePolicyRow(rows[0]) : policy;
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to persist payment failure policy in PostgreSQL');
    }
  }

  /**
   * Persists durable audit log and outbox event records inside a single PostgreSQL transaction
   * when an initialized DataSource is available; returns false for offline unit test harnesses.
   */
  async recordAuditAndOutboxAsync(params: {
    actorId: string;
    actorRole: string;
    operation: string;
    entityType: string;
    resourceId: string;
    payload: Record<string, unknown>;
  }): Promise<boolean> {
    const ds = this.dataSource;
    if (!ds?.isInitialized) {
      return false;
    }
    try {
      const requestId = randomUUID();
      const eventId = randomUUID();
      const resolvedAggregateId = UUID_V4_REGEX.test(params.resourceId) ? params.resourceId : requestId;
      const libraryId =
        typeof params.payload.libraryId === 'string' && UUID_V4_REGEX.test(params.payload.libraryId)
          ? params.payload.libraryId
          : null;

      await ds.transaction(async (manager) => {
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
           )
           VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', $4, $5, $6, $7::jsonb, $8)`,
          [
            resolvedActorId,
            params.actorRole,
            params.operation,
            params.entityType,
            params.resourceId,
            requestId,
            JSON.stringify(params.payload),
            libraryId,
          ],
        );
        await manager.query(
          `INSERT INTO public.outbox_events (
             id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
           )
           VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
          [eventId, params.operation, resolvedAggregateId, JSON.stringify({ ...params.payload, resourceId: params.resourceId })],
        );
      });
      return true;
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException(
        'Failed to record billing invoice audit log and outbox event in PostgreSQL',
      );
    }
  }

  list(filters: {
    search?: string;
    status?: string;
    billingCycle?: string;
    gateway?: string;
    page: number;
    limit: number;
  }): {
    items: readonly SuperadminBillingInvoiceRecord[];
    total: number;
    page: number;
    limit: number;
  } {
    return this.filterSlice(Array.from(this.records.values()), filters);
  }

  async listAsync(filters: {
    search?: string;
    status?: string;
    billingCycle?: string;
    gateway?: string;
    page: number;
    limit: number;
  }): Promise<{
    items: readonly SuperadminBillingInvoiceRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) {
      return this.filterSlice(Array.from(this.records.values()), filters);
    }

    const searchPattern = filters.search?.trim() ? `%${filters.search.trim()}%` : null;
    const status = filters.status && filters.status !== 'ALL' ? filters.status.trim() : null;
    const billingCycle = filters.billingCycle && filters.billingCycle !== 'ALL' ? filters.billingCycle.trim() : null;
    const gateway = filters.gateway && filters.gateway !== 'ALL' ? filters.gateway.trim() : null;
    const offset = (filters.page - 1) * filters.limit;

    const whereSql = `
      deleted_at IS NULL
      AND (
        $1::text IS NULL
        OR id ILIKE $1::text
        OR invoice_number ILIKE $1::text
        OR tenant ILIKE $1::text
        OR gst ILIKE $1::text
      )
      AND ($2::text IS NULL OR status = $2::text)
      AND ($3::text IS NULL OR billing_cycle = $3::text)
      AND ($4::text IS NULL OR gateway = $4::text)
    `;

    try {
      const [countRows, itemRows] = await Promise.all([
        ds.query(`SELECT count(*)::int AS total FROM public.superadmin_billing_invoices_records WHERE ${whereSql}`, [
          searchPattern,
          status,
          billingCycle,
          gateway,
        ]) as Promise<Array<{ total?: number }>>,
        ds.query(
          `SELECT ${INVOICE_SELECT_COLUMNS}
           FROM public.superadmin_billing_invoices_records
           WHERE ${whereSql}
           ORDER BY updated_at DESC, id DESC
           LIMIT $5::int OFFSET $6::int`,
          [searchPattern, status, billingCycle, gateway, filters.limit, offset],
        ) as Promise<BillingInvoiceRow[]>,
      ]);

      return {
        items: itemRows.map((r) => mapInvoiceRow(r)),
        total: Number(countRows[0]?.total ?? 0),
        page: filters.page,
        limit: filters.limit,
      };
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to query paginated billing invoices from PostgreSQL');
    }
  }

  private filterSlice(
    rows: readonly SuperadminBillingInvoiceRecord[],
    filters: {
      search?: string;
      status?: string;
      billingCycle?: string;
      gateway?: string;
      page: number;
      limit: number;
    },
  ) {
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const cycle = filters.billingCycle?.trim() ?? '';
    const gateway = filters.gateway?.trim() ?? '';

    const filtered = rows.filter((inv) => {
      if (search) {
        const hay = `${inv.id} ${inv.invoiceNumber} ${inv.tenant} ${inv.gst}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      if (status && status !== 'ALL' && inv.status !== status) return false;
      if (cycle && cycle !== 'ALL' && inv.billingCycle !== cycle) return false;
      if (gateway && gateway !== 'ALL' && inv.gateway !== gateway) return false;
      return true;
    });

    const start = (filters.page - 1) * filters.limit;
    return {
      items: filtered.slice(start, start + filters.limit),
      total: filtered.length,
      page: filters.page,
      limit: filters.limit,
    };
  }

  /** Lists non-deleted libraries from PostgreSQL for invoice tenant dropdowns. */
  async listLibrariesAsync(): Promise<readonly Record<string, unknown>[]> {
    const ds = this.assertDbOrTestHarness();
    if (!ds) return [];
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, code, name, city, state, address, postal_code, legal_business_name, contact_email, contact_phone, tax_registration_number, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC LIMIT 100`,
      )) as Array<Record<string, unknown>>;
      return rows.map((r) => ({
        id: String(r.id ?? ''), code: String(r.code ?? ''), name: String(r.name ?? ''),
        legalName: String(r.legal_business_name ?? r.name ?? ''), legalBusinessName: String(r.legal_business_name ?? r.name ?? ''),
        address: String(r.address ?? ''), billingAddress: String(r.address ?? ''),
        city: String(r.city ?? ''), state: String(r.state ?? ''), postalCode: String(r.postal_code ?? ''),
        gstin: String(r.tax_registration_number ?? ''), gst: String(r.tax_registration_number ?? ''),
        email: String(r.contact_email ?? ''), phone: String(r.contact_phone ?? ''), status: String(r.status ?? 'ACTIVE'),
      }));
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to load libraries from PostgreSQL');
    }
  }
}
