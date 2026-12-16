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
        `SELECT payload FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SuperadminBillingInvoiceRecord }>;
      return rows.map((r) => r.payload);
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
        `INSERT INTO public.superadmin_billing_invoices_records (id, invoice_number, payload, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET invoice_number = EXCLUDED.invoice_number, payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, record.invoiceNumber, JSON.stringify(record)],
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
        `SELECT payload FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL AND (id = $1 OR invoice_number = $1) LIMIT 1`,
        [idOrNumber],
      )) as Array<{ payload: SuperadminBillingInvoiceRecord }>;
      return rows[0]?.payload ?? null;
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
        `SELECT payload FROM public.superadmin_billing_failure_policies WHERE id = 'default' LIMIT 1`,
      )) as Array<{ payload: SuperadminPaymentFailurePolicy }>;
      return rows[0]?.payload ?? this.failurePolicy;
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
        `INSERT INTO public.superadmin_billing_failure_policies (id, payload, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [JSON.stringify(policy)],
      )) as Array<{ payload?: SuperadminPaymentFailurePolicy }>;
      return rows[0]?.payload ?? policy;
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
        OR COALESCE(payload->>'tenant', '') ILIKE $1::text
        OR COALESCE(payload->>'gst', '') ILIKE $1::text
      )
      AND ($2::text IS NULL OR payload->>'status' = $2::text)
      AND ($3::text IS NULL OR payload->>'billingCycle' = $3::text)
      AND ($4::text IS NULL OR payload->>'gateway' = $4::text)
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
          `SELECT payload
           FROM public.superadmin_billing_invoices_records
           WHERE ${whereSql}
           ORDER BY updated_at DESC, id DESC
           LIMIT $5::int OFFSET $6::int`,
          [searchPattern, status, billingCycle, gateway, filters.limit, offset],
        ) as Promise<Array<{ payload: SuperadminBillingInvoiceRecord }>>,
      ]);

      return {
        items: itemRows.map((r) => r.payload),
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
