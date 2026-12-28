// RESPONSIBILITY: Persistence facade for billing-invoices (search): parameterized PostgreSQL access on superadmin_billing_invoices_records and superadmin_billing_failure_policies (fail-closed without DataSource unless seeded in offline tests).
// FLOW: Services -> SuperadminBillingInvoicesSearchRepository -> helpers -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { computeBillingInvoicesKpiSummary } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-domain/superadmin-billing-invoices-read-model.domain.js';
import { SuperadminBillingInvoicesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { loadGstTaxRates, type GstTaxRates } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-promo.helper.js';
import {
  mapFailurePolicyRow, mapInvoiceRow, type BillingFailurePolicyRow, type BillingInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-persistence.mapper.js';
import {
  assertDbOrTestHarness, DEFAULT_FAILURE_POLICY, FAILURE_POLICY_SELECT_COLUMNS, filterInvoicesSlice,
  INVOICE_SELECT_COLUMNS, mapLibraryOptionRow, type InvoiceAuditOutboxMeta, type InvoiceListFilters,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import {
  computeInvoicesSummarySql, queryPaginatedInvoices, saveFailurePolicyWithAuditAndOutboxTx,
  saveInvoiceWithAuditAndOutboxTx, upsertFailurePolicy, upsertInvoiceRecord, writeAuditAndOutboxWithManager,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-tx.helpers.js';
import type {
  SuperadminBillingInvoiceRecord, SuperadminBillingInvoicesKpiSummary, SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@Injectable()
export class SuperadminBillingInvoicesSearchRepository {
  private readonly records = new Map<string, SuperadminBillingInvoiceRecord>();
  private seededForOfflineTest = false;
  private failurePolicy: SuperadminPaymentFailurePolicy = { ...DEFAULT_FAILURE_POLICY };

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertDb(): DataSource | null {
    return assertDbOrTestHarness(this.dataSource, this.seededForOfflineTest);
  }

  seed(records: readonly SuperadminBillingInvoiceRecord[]): void {
    this.seededForOfflineTest = true;
    this.records.clear();
    for (const item of records) this.records.set(item.id, item);
  }
  save(record: SuperadminBillingInvoiceRecord): void {
    if (!this.seededForOfflineTest) throw new SuperadminBillingInvoicesInternalException('Synchronous save is only supported in offline test harness');
    this.records.set(record.id, record);
  }
  async saveAsync(record: SuperadminBillingInvoiceRecord): Promise<void> {
    const ds = this.assertDb();
    if (!ds) { this.records.set(record.id, record); return; }
    await upsertInvoiceRecord(ds, record);
  }
  all(): readonly SuperadminBillingInvoiceRecord[] { return Array.from(this.records.values()); }

  async allAsync(): Promise<readonly SuperadminBillingInvoiceRecord[]> {
    const ds = this.assertDb();
    if (!ds) return Array.from(this.records.values());
    try {
      const rows = (await ds.query(
        `SELECT ${INVOICE_SELECT_COLUMNS} FROM public.superadmin_billing_invoices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC`,
      )) as BillingInvoiceRow[];
      return rows.map((r) => mapInvoiceRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to load billing invoices from PostgreSQL');
    }
  }

  findByIdOrNumber(idOrNumber: string): SuperadminBillingInvoiceRecord | null {
    const direct = this.records.get(idOrNumber);
    if (direct) return direct;
    for (const inv of this.records.values()) {
      if (inv.invoiceNumber === idOrNumber) return inv;
    }
    return null;
  }

  async findByIdOrNumberAsync(idOrNumber: string): Promise<SuperadminBillingInvoiceRecord | null> {
    const ds = this.assertDb();
    if (!ds) return this.findByIdOrNumber(idOrNumber);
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

  getFailurePolicy(): SuperadminPaymentFailurePolicy {
    return this.failurePolicy;
  }

  hasInitializedDataSource(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  async getFailurePolicyAsync(): Promise<SuperadminPaymentFailurePolicy> {
    const ds = this.assertDb();
    if (!ds) return this.failurePolicy;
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

  saveFailurePolicy(policy: SuperadminPaymentFailurePolicy): SuperadminPaymentFailurePolicy {
    this.failurePolicy = policy;
    return this.failurePolicy;
  }

  async saveFailurePolicyAsync(policy: SuperadminPaymentFailurePolicy): Promise<SuperadminPaymentFailurePolicy> {
    const ds = this.assertDb();
    if (!ds) {
      this.failurePolicy = policy;
      return this.failurePolicy;
    }
    return upsertFailurePolicy(ds, policy);
  }

  async saveWithAuditAndOutboxAsync(
    params: Omit<InvoiceAuditOutboxMeta, 'resourceId'> & {
      record: SuperadminBillingInvoiceRecord;
      expectedRevision?: number;
    },
  ): Promise<boolean> {
    const ds = this.assertDb();
    if (!ds) {
      this.records.set(params.record.id, params.record);
      return false;
    }
    const saved = await saveInvoiceWithAuditAndOutboxTx(ds, params);
    params.record = saved;
    return true;
  }

  async saveFailurePolicyWithAuditAndOutboxAsync(
    params: InvoiceAuditOutboxMeta & { policy: SuperadminPaymentFailurePolicy },
  ): Promise<{ policy: SuperadminPaymentFailurePolicy; persistedDurably: boolean }> {
    const ds = this.assertDb();
    if (!ds) {
      this.failurePolicy = params.policy;
      return { policy: this.failurePolicy, persistedDurably: false };
    }
    const saved = await saveFailurePolicyWithAuditAndOutboxTx(ds, params);
    return { policy: saved, persistedDurably: true };
  }

  async recordAuditAndOutboxAsync(params: InvoiceAuditOutboxMeta): Promise<boolean> {
    const ds = this.dataSource;
    if (!ds?.isInitialized) return false;
    try {
      await ds.transaction(async (manager) => writeAuditAndOutboxWithManager(manager, params));
      return true;
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to record billing invoice audit log and outbox event in PostgreSQL');
    }
  }

  list(filters: InvoiceListFilters) {
    return filterInvoicesSlice(Array.from(this.records.values()), filters);
  }

  async listAsync(filters: InvoiceListFilters) {
    const ds = this.assertDb();
    return ds ? queryPaginatedInvoices(ds, filters) : filterInvoicesSlice(Array.from(this.records.values()), filters);
  }

  async computeSummaryAsync(): Promise<SuperadminBillingInvoicesKpiSummary> {
    const ds = this.assertDb();
    return ds ? computeInvoicesSummarySql(ds) : computeBillingInvoicesKpiSummary(Array.from(this.records.values()));
  }

  async getGstTaxRatesAsync(): Promise<GstTaxRates> {
    const ds = this.assertDb();
    return ds ? loadGstTaxRates(ds) : {};
  }

  async listLibrariesAsync(): Promise<readonly Record<string, unknown>[]> {
    const ds = this.assertDb();
    if (!ds) return [];
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, code, name, city, state, address, postal_code, legal_business_name, contact_email, contact_phone, tax_registration_number, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 100`,
      )) as Array<Record<string, unknown>>;
      return rows.map((r) => mapLibraryOptionRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminBillingInvoicesInternalException) throw error;
      throw new SuperadminBillingInvoicesInternalException('Failed to load libraries from PostgreSQL');
    }
  }
}
