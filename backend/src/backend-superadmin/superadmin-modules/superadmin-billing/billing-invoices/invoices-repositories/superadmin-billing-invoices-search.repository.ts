// FLOW: Service -> Repository -> Database
import { Injectable } from '@nestjs/common';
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

  seed(records: readonly SuperadminBillingInvoiceRecord[]): void {
    this.records.clear();
    for (const item of records) {
      this.records.set(item.id, item);
    }
  }

  save(record: SuperadminBillingInvoiceRecord): void {
    this.records.set(record.id, record);
  }

  all(): readonly SuperadminBillingInvoiceRecord[] {
    return Array.from(this.records.values());
  }

  findByIdOrNumber(idOrNumber: string): SuperadminBillingInvoiceRecord | null {
    const direct = this.records.get(idOrNumber);
    if (direct) return direct;
    for (const inv of this.records.values()) {
      if (inv.invoiceNumber === idOrNumber) return inv;
    }
    return null;
  }

  getFailurePolicy(): SuperadminPaymentFailurePolicy {
    return this.failurePolicy;
  }

  saveFailurePolicy(policy: SuperadminPaymentFailurePolicy): SuperadminPaymentFailurePolicy {
    this.failurePolicy = policy;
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
    const search = filters.search?.trim().toLowerCase() ?? '';
    const status = filters.status?.trim() ?? '';
    const cycle = filters.billingCycle?.trim() ?? '';
    const gateway = filters.gateway?.trim() ?? '';

    const filtered = Array.from(this.records.values()).filter((inv) => {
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
