// RESPONSIBILITY: Shared SQL constants, parameter builders, in-memory filter slice, and row mapping helpers for billing-invoices persistence.
// FLOW: SuperadminBillingInvoicesSearchRepository -> superadmin-billing-invoices-search.helpers.ts

import type { DataSource } from 'typeorm';

import { SuperadminBillingInvoicesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import type {
  SuperadminBillingInvoiceRecord,
  SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const INVOICE_SELECT_COLUMNS =
  'id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin, invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type, status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle, paid_amount, balance_due, retry_count, failure_reason, webhook_verified, payment_reference, utr, verified_at, verified_by, credit_note_id, items, revision, updated_at';

export const FAILURE_POLICY_SELECT_COLUMNS =
  'max_retries, retry_interval_hours, grace_days_before_suspension, auto_suspend_on_final_failure, notify_whatsapp_on_failure, notify_email_on_failure, updated_at';

export const INVOICE_INSERT_COLUMNS_SQL = `id, invoice_number, library_id, tenant, legal_name, billing_address, city_state_pin,
  invoice_date, due_date, amount, subtotal, discount, cgst, sgst, igst, tax_type,
  status, method, gateway, gst, phone, email, contact, plan_name, billing_cycle,
  paid_amount, balance_due, retry_count, failure_reason, webhook_verified, credit_note_id,
  items, revision, updated_at`;

export const INVOICE_INSERT_VALUES_SQL = `$1, $2, $3, $4, $5, $6, $7,
  $8, $9, $10, $11, $12, $13, $14, $15, $16,
  $17, $18, $19, $20, $21, $22, $23, $24, $25,
  $26, $27, $28, $29, $30, $31,
  $32::jsonb, $33, NOW()`;

export const DEFAULT_FAILURE_POLICY: SuperadminPaymentFailurePolicy = {
  maxRetries: 3,
  retryIntervalHours: 24,
  graceDaysBeforeSuspension: 7,
  autoSuspendOnFinalFailure: true,
  notifyWhatsappOnFailure: true,
  notifyEmailOnFailure: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

export type InvoiceListFilters = {
  search?: string;
  status?: string;
  billingCycle?: string;
  method?: string;
  gateway?: string;
  page: number;
  limit: number;
};

export type InvoiceAuditOutboxMeta = {
  actorId: string;
  actorRole: string;
  operation: string;
  entityType: string;
  resourceId: string;
  payload: Record<string, unknown>;
};

export type QueryableManager = {
  query: (sql: string, parameters?: unknown[]) => Promise<unknown>;
};

export function assertDbOrTestHarness(
  dataSource: DataSource | undefined,
  seededForOfflineTest: boolean,
): DataSource | null {
  if (dataSource) {
    if (!dataSource.isInitialized) {
      throw new SuperadminBillingInvoicesInternalException(
        'PostgreSQL DataSource is not initialized for billing invoices',
      );
    }
    return dataSource;
  }
  if (seededForOfflineTest) {
    return null;
  }
  throw new SuperadminBillingInvoicesInternalException(
    'PostgreSQL DataSource is required for billing invoices persistence',
  );
}

export function buildInvoiceWriteParams(record: SuperadminBillingInvoiceRecord): unknown[] {
  return [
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
  ];
}

export function buildFailurePolicyParams(policy: SuperadminPaymentFailurePolicy): unknown[] {
  return [
    Number(policy.maxRetries ?? 3),
    Number(policy.retryIntervalHours ?? 24),
    Number(policy.graceDaysBeforeSuspension ?? 7),
    Boolean(policy.autoSuspendOnFinalFailure),
    Boolean(policy.notifyWhatsappOnFailure),
    Boolean(policy.notifyEmailOnFailure),
  ];
}

export function filterInvoicesSlice(
  rows: readonly SuperadminBillingInvoiceRecord[],
  filters: InvoiceListFilters,
): {
  items: readonly SuperadminBillingInvoiceRecord[];
  total: number;
  page: number;
  limit: number;
} {
  const search = filters.search?.trim().toLowerCase() ?? '';
  const status = filters.status?.trim() ?? '';
  const cycle = filters.billingCycle?.trim() ?? '';
  const method = filters.method?.trim() ?? '';
  const gateway = filters.gateway?.trim() ?? '';

  const filtered = rows.filter((inv) => {
    if (search) {
      const hay = `${inv.id} ${inv.invoiceNumber} ${inv.tenant} ${inv.gst}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    if (status && status !== 'ALL' && inv.status !== status) return false;
    if (cycle && cycle !== 'ALL' && inv.billingCycle !== cycle) return false;
    if (method && method !== 'ALL' && inv.method.toLowerCase() !== method.toLowerCase()) return false;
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

export function formatZodValidationMessage(error: {
  readonly issues?: readonly { readonly path?: readonly (string | number | symbol)[]; readonly message?: string }[];
}): string {
  const issues = Array.isArray(error.issues) ? error.issues : [];
  if (issues.length === 0) return 'Invalid billing invoices request payload.';
  const parts = issues.slice(0, 4).map((issue) => {
    const field = Array.isArray(issue.path) && issue.path.length > 0 ? issue.path.map(String).join('.') : 'payload';
    const msg = String(issue.message ?? 'Invalid value').replace(/[\r\n]+/g, ' ').trim();
    return `${field}: ${msg}`;
  });
  return parts.join('; ').slice(0, 240);
}

export function mapLibraryOptionRow(r: Record<string, unknown>): Record<string, unknown> {
  return {
    id: String(r.id ?? ''),
    code: String(r.code ?? ''),
    name: String(r.name ?? ''),
    legalName: String(r.legal_business_name ?? r.name ?? ''),
    legalBusinessName: String(r.legal_business_name ?? r.name ?? ''),
    address: String(r.address ?? ''),
    billingAddress: String(r.address ?? ''),
    city: String(r.city ?? ''),
    state: String(r.state ?? ''),
    postalCode: String(r.postal_code ?? ''),
    gstin: String(r.tax_registration_number ?? ''),
    gst: String(r.tax_registration_number ?? ''),
    email: String(r.contact_email ?? ''),
    phone: String(r.contact_phone ?? ''),
    status: String(r.status ?? 'ACTIVE'),
  };
}
