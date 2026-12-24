// RESPONSIBILITY: Pure row mappers, LIKE wildcard escaper, IP check, and offline slice filter for billing-invoices persistence (Rule 7, Rule 92).
// FLOW: SuperadminBillingInvoicesSearchRepository -> superadmin-billing-invoices-persistence.mapper.ts

import { isIP } from 'node:net';

import type {
  SuperadminBillingInvoiceRecord,
  SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export interface BillingInvoiceRow {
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
  readonly payment_reference?: string | null;
  readonly utr?: string | null;
  readonly verified_at?: Date | string | null;
  readonly verified_by?: string | null;
  readonly credit_note_id: string | null;
  readonly items: SuperadminBillingInvoiceRecord['items'] | string | null;
  readonly revision: number;
  readonly updated_at: Date | string | null;
}

export interface BillingFailurePolicyRow {
  readonly max_retries: number;
  readonly retry_interval_hours: number;
  readonly grace_days_before_suspension: number;
  readonly auto_suspend_on_final_failure: boolean;
  readonly notify_whatsapp_on_failure: boolean;
  readonly notify_email_on_failure: boolean;
  readonly updated_at: Date | string | null;
}

export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function normalizeAuditIp(value?: string | null): string | null {
  const candidate = value?.split(',')[0]?.trim() ?? '';
  return !candidate || candidate.length > 45 || isIP(candidate) === 0 ? null : candidate;
}
function toIsoOrEmpty(value?: Date | string | null): string {
  if (!value) return '';
  return value instanceof Date ? (Number.isNaN(value.getTime()) ? '' : value.toISOString()) : String(value).trim();
}

export function mapInvoiceRow(row: BillingInvoiceRow): SuperadminBillingInvoiceRecord {
  const parsedItems =
    typeof row.items === 'string'
      ? (JSON.parse(row.items) as SuperadminBillingInvoiceRecord['items'])
      : Array.isArray(row.items) ? row.items : [];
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
    amount: Number(row.amount ?? 0), subtotal: Number(row.subtotal ?? 0), discount: Number(row.discount ?? 0),
    cgst: Number(row.cgst ?? 0), sgst: Number(row.sgst ?? 0), igst: Number(row.igst ?? 0),
    taxType: row.tax_type, status: row.status, method: row.method,
    ...(row.gateway != null ? { gateway: row.gateway } : {}),
    gst: row.gst,
    ...(row.phone != null ? { phone: row.phone } : {}),
    ...(row.email != null ? { email: row.email } : {}),
    ...(row.contact != null ? { contact: row.contact } : {}),
    ...(row.plan_name != null ? { planName: row.plan_name } : {}),
    billingCycle: row.billing_cycle,
    paidAmount: Number(row.paid_amount ?? 0), balanceDue: Number(row.balance_due ?? 0),
    retryCount: Number(row.retry_count ?? 0),
    ...(row.failure_reason != null ? { failureReason: row.failure_reason } : {}),
    webhookVerified: Boolean(row.webhook_verified),
    ...(row.payment_reference != null ? { paymentReference: row.payment_reference } : {}),
    ...(row.utr != null ? { utr: row.utr } : {}),
    ...(row.verified_at != null ? { verifiedAt: toIsoOrEmpty(row.verified_at) } : {}),
    ...(row.verified_by != null ? { verifiedBy: row.verified_by } : {}),
    ...(row.credit_note_id != null ? { creditNoteId: row.credit_note_id } : {}),
    items: parsedItems,
    revision: Number(row.revision ?? 0),
    updatedAt: toIsoOrEmpty(row.updated_at),
  };
}

export function mapFailurePolicyRow(row: BillingFailurePolicyRow): SuperadminPaymentFailurePolicy {
  return {
    maxRetries: Number(row.max_retries ?? 3),
    retryIntervalHours: Number(row.retry_interval_hours ?? 24),
    graceDaysBeforeSuspension: Number(row.grace_days_before_suspension ?? 7),
    autoSuspendOnFinalFailure: Boolean(row.auto_suspend_on_final_failure),
    notifyWhatsappOnFailure: Boolean(row.notify_whatsapp_on_failure),
    notifyEmailOnFailure: Boolean(row.notify_email_on_failure),
    updatedAt: toIsoOrEmpty(row.updated_at),
  };
}
