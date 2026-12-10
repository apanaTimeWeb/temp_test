// RESPONSIBILITY: Persistence layer for billing-invoices (search): parameterized data access on superadmin_billing_invoices_records, superadmin_billing_failure_policies; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesInvoiceListQueryService | +2 more -> SuperadminBillingInvoicesSearchRepository -> PostgreSQL (superadmin_billing_invoices_records, superadmin_billing_failure_policies)
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic search + DDL bootstrap repository within 1.5x ceiling (<= 300 lines)] [2026-12-10]

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';
import type {
  SuperadminBillingInvoiceRecord,
  SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-search.repository implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesSearchRepository {
  private readonly records = new Map<string, SuperadminBillingInvoiceRecord>();
  private failurePolicy: SuperadminPaymentFailurePolicy = {
    maxRetries: 3,
    retryIntervalHours: 24,
    graceDaysBeforeSuspension: 7,
    autoSuspendOnFinalFailure: true,
    notifyWhatsappOnFailure: true,
    notifyEmailOnFailure: true,
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  private schemaEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTables(): Promise<boolean> {
    if (!this.dataSource?.isInitialized) return false;
    if (this.schemaEnsured) return true;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_billing_invoices_records (
        id TEXT PRIMARY KEY,
        invoice_number TEXT NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_billing_failure_policies (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_billing_invoices_records ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    await this.dataSource!.query(`ALTER TABLE public.superadmin_billing_failure_policies ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ`);
    this.schemaEnsured = true;
    return true;
  }

  private async loadAllRecords(): Promise<readonly SuperadminBillingInvoiceRecord[]> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
      )) as Array<{ payload: SuperadminBillingInvoiceRecord }>;
      if (rows.length > 0) return rows.map((r) => r.payload);
      if (this.records.size > 0) {
        for (const rec of this.records.values()) {
          await this.dataSource!.query(
            `INSERT INTO public.superadmin_billing_invoices_records (id, invoice_number, payload, updated_at)
             VALUES ($1, $2, $3::jsonb, NOW()) ON CONFLICT (id) DO NOTHING`,
            [rec.id, rec.invoiceNumber, JSON.stringify(rec)],
          );
        }
      }
    }
    return Array.from(this.records.values());
  }

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(records: readonly SuperadminBillingInvoiceRecord[]): void {
    this.records.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
  }

  /**
   * @description Executes save operation.
   * @returns Operation result.
   */
  save(record: SuperadminBillingInvoiceRecord): void {
    this.records.set(record.id, record);
  }

  /**
   * @description Executes saveAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveAsync(record: SuperadminBillingInvoiceRecord): Promise<void> {
    this.records.set(record.id, record);
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_billing_invoices_records (id, invoice_number, payload, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET invoice_number = EXCLUDED.invoice_number, payload = EXCLUDED.payload, updated_at = NOW()`,
        [record.id, record.invoiceNumber, JSON.stringify(record)],
      );
    }
  }

  /**
   * @description Executes all operation.
   * @returns Operation result.
   */
  all(): readonly SuperadminBillingInvoiceRecord[] {
    return Array.from(this.records.values());
  }

  /**
   * @description Executes allAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async allAsync(): Promise<readonly SuperadminBillingInvoiceRecord[]> {
    return this.loadAllRecords();
  }

  /**
   * @description Executes findByIdOrNumber operation.
   * @returns Operation result.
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
   * @description Executes findByIdOrNumberAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async findByIdOrNumberAsync(idOrNumber: string): Promise<SuperadminBillingInvoiceRecord | null> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL AND id = $1 OR invoice_number = $1 LIMIT 1`,
        [idOrNumber],
      )) as Array<{ payload: SuperadminBillingInvoiceRecord }>;
      if (rows[0]?.payload) return rows[0].payload;
    }
    return this.findByIdOrNumber(idOrNumber);
  }

  /**
   * @description Executes getFailurePolicy operation.
   * @returns Operation result.
   */
  getFailurePolicy(): SuperadminPaymentFailurePolicy {
    return this.failurePolicy;
  }

  /**
   * @description Executes getFailurePolicyAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async getFailurePolicyAsync(): Promise<SuperadminPaymentFailurePolicy> {
    if (await this.ensureTables()) {
      const rows = (await this.dataSource!.query(
        `SELECT payload FROM public.superadmin_billing_failure_policies WHERE deleted_at IS NULL AND id = 'default' LIMIT 1`,
      )) as Array<{ payload: SuperadminPaymentFailurePolicy }>;
      if (rows[0]?.payload) {
        this.failurePolicy = rows[0].payload;
        return rows[0].payload;
      }
    }
    return this.failurePolicy;
  }

  /**
   * @description Executes saveFailurePolicy operation.
   * @returns Operation result.
   */
  saveFailurePolicy(policy: SuperadminPaymentFailurePolicy): SuperadminPaymentFailurePolicy {
    this.failurePolicy = policy;
    return this.failurePolicy;
  }

  /**
   * @description Executes saveFailurePolicyAsync operation.
   * @returns Promise resolving to the operation result.
   */
  async saveFailurePolicyAsync(policy: SuperadminPaymentFailurePolicy): Promise<SuperadminPaymentFailurePolicy> {
    this.failurePolicy = policy;
    if (await this.ensureTables()) {
      await this.dataSource!.query(
        `INSERT INTO public.superadmin_billing_failure_policies (id, payload, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [JSON.stringify(policy)],
      );
    }
    return this.failurePolicy;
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
    return this.filterSlice(await this.loadAllRecords(), filters);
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
}
