// RESPONSIBILITY: Pure DTO normalization and payload mappers for billing_invoices (Strict WET).
// FLOW: useSuperadminBillingInvoices -> SuperadminBillingInvoicesMappers -> superadmin_billing_invoices.api
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import type { SuperadminCreateInvoiceFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toMinorPaise = (amount: number): bigint =>
  Number.isFinite(amount) ? BigInt(Math.round(amount * 100)) : 0n;

const fromMinorPaise = (minor: bigint): number => Number(minor) / 100;

const applyBasisPoints = (minor: bigint, percent: number): bigint =>
  (minor * BigInt(Math.round(percent * 100)) + 5000n) / 10000n;

/** Exact integer paise GST split matching backend computeGstSplit (9% CGST + 9% SGST or 18% IGST). */
export function computeInvoiceGstSplit(input: {
  subtotal: number;
  discount: number;
  taxType: 'intra' | 'inter';
}): { taxableAmount: number; cgst: number; sgst: number; igst: number; totalAmount: number } {
  const rawTaxable = toMinorPaise(input.subtotal) - toMinorPaise(input.discount);
  const taxableMinor = rawTaxable > 0n ? rawTaxable : 0n;
  if (input.taxType === 'intra') {
    const cgstMinor = applyBasisPoints(taxableMinor, 9);
    const sgstMinor = applyBasisPoints(taxableMinor, 9);
    return {
      taxableAmount: fromMinorPaise(taxableMinor),
      cgst: fromMinorPaise(cgstMinor),
      sgst: fromMinorPaise(sgstMinor),
      igst: 0,
      totalAmount: fromMinorPaise(taxableMinor + cgstMinor + sgstMinor),
    };
  }
  const igstMinor = applyBasisPoints(taxableMinor, 18);
  return {
    taxableAmount: fromMinorPaise(taxableMinor),
    cgst: 0,
    sgst: 0,
    igst: fromMinorPaise(igstMinor),
    totalAmount: fromMinorPaise(taxableMinor + igstMinor),
  };
}

export function buildInvoiceFromFormValues(
  values: SuperadminCreateInvoiceFormValues,
  selectedLibraryId: string,
): SuperadminBillingInvoiceSample {
  const split = computeInvoiceGstSplit({
    subtotal: values.subtotal,
    discount: values.discount,
    ...(values.promoCode.trim() ? { promoCode: values.promoCode.trim().toUpperCase() } : {}),
    taxType: values.taxType,
  });
  return {
    id: values.invoiceId.trim(),
    ...(selectedLibraryId ? { libraryId: selectedLibraryId } : {}),
    tenant: values.tenant.trim(),
    legalName: values.legalName.trim() || values.tenant.trim(),
    billingAddress: values.billingAddress.trim(),
    cityStatePin: values.cityStatePin.trim(),
    date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    dueDate: new Date(Date.now() + 10 * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    amount: split.totalAmount,
    subtotal: values.subtotal,
    discount: values.discount,
    ...(values.promoCode.trim() ? { promoCode: values.promoCode.trim().toUpperCase() } : {}),
    cgst: split.cgst > 0 ? split.cgst : undefined,
    sgst: split.sgst > 0 ? split.sgst : undefined,
    igst: split.igst > 0 ? split.igst : undefined,
    status: values.status,
    method: values.method,
    gateway: values.method === 'Card' ? 'Stripe' : values.method === 'Bank Transfer' ? 'Direct Transfer' : 'Razorpay',
    gst: values.gst.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    contact: 'Finance Manager',
    planName: `${values.billingCycle} Platform SaaS Subscription`,
    billingCycle: values.billingCycle,
    webhookVerified: false,
    items: [{ description: `Platform SaaS Subscription (${values.billingCycle})`, quantity: 1, rate: values.subtotal, amount: values.subtotal, sacCode: '998313' }],
  };
}

export function normalizeBillingInvoice(raw: unknown): SuperadminBillingInvoiceSample | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const rawId = typeof r.id === 'string' ? r.id.trim() : '';
  const invoiceNumber = typeof r.invoiceNumber === 'string' ? r.invoiceNumber.trim() : '';
  const displayId = invoiceNumber || rawId;
  if (!displayId) return null;
  const gatewayRaw = typeof r.gateway === 'string' ? r.gateway : undefined;
  const gateway =
    gatewayRaw === 'Razorpay' || gatewayRaw === 'Stripe' || gatewayRaw === 'UPI' || gatewayRaw === 'Direct Transfer'
      ? gatewayRaw
      : undefined;
  const paymentReference = typeof r.paymentReference === 'string' ? r.paymentReference.trim() || undefined : undefined;
  const utr = typeof r.utr === 'string' ? r.utr.trim() || undefined : undefined;
  const verifiedAt = typeof r.verifiedAt === 'string' ? r.verifiedAt.trim() || undefined : undefined;
  const verifiedBy = typeof r.verifiedBy === 'string' ? r.verifiedBy.trim() || undefined : undefined;
  const revision = typeof r.revision === 'number' && Number.isFinite(r.revision) ? r.revision : undefined;
  const cycleRaw = String(r.billingCycle ?? '');
  const billingCycle = cycleRaw === 'Annual' || cycleRaw === 'Half-Yearly' || cycleRaw === 'Monthly' ? cycleRaw : undefined;
  return {
    ...(r as unknown as SuperadminBillingInvoiceSample),
    id: displayId,
    backendId: rawId || displayId,
    invoiceNumber: invoiceNumber || undefined,
    gateway,
    billingCycle,
    paymentReference,
    utr,
    verifiedAt,
    verifiedBy,
    revision,
  };
}

export function toCreateInvoicePayload(inv: SuperadminBillingInvoiceSample): Record<string, unknown> {
  const isUuid = typeof inv.libraryId === 'string' && UUID_REGEX.test(inv.libraryId.trim());
  const cycleRaw = String(inv.billingCycle ?? '');
  const normalizedCycle =
    cycleRaw === 'Annual' || cycleRaw === 'Yearly'
      ? 'Annual'
      : cycleRaw === 'Half-Yearly' || cycleRaw === 'HALF_YEARLY'
        ? 'Half-Yearly'
        : 'Monthly';
  return {
    invoiceId: inv.id.trim(),
    ...(isUuid ? { libraryId: inv.libraryId!.trim() } : {}),
    tenant: inv.tenant,
    ...(inv.legalName ? { legalName: inv.legalName } : {}),
    ...(inv.billingAddress ? { billingAddress: inv.billingAddress } : {}),
    ...(inv.cityStatePin ? { cityStatePin: inv.cityStatePin } : {}),
    ...(inv.gst && inv.gst.trim().length === 15 ? { gst: inv.gst.trim() } : {}),
    subtotal: Number(inv.subtotal || inv.amount || 1),
    discount: Number(inv.discount || 0),
    ...(inv.promoCode?.trim() ? { promoCode: inv.promoCode.trim().toUpperCase() } : {}),
    taxType: (inv.igst ?? 0) > 0 ? 'inter' : 'intra',
    method: inv.method || 'UPI',
    status: inv.status || 'Pending',
    billingCycle: normalizedCycle,
    ...(inv.email ? { email: inv.email } : {}),
    ...(inv.phone ? { phone: inv.phone } : {}),
    ...(inv.gateway ? { gateway: inv.gateway } : {}),
  };
}

export function normalizeBillingSummary(raw: unknown): import('@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes').SuperadminBillingInvoicesSummary | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  const data = 'data' in r && r.data && typeof r.data === 'object' ? (r.data as Record<string, unknown>) : r;
  const summary = data.summary;
  if (!summary || typeof summary !== 'object') return undefined;
  const s = summary as Record<string, unknown>;
  const num = (k: string) => (typeof s[k] === 'number' && Number.isFinite(s[k]) ? (s[k] as number) : 0);
  return {
    totalInvoices: num('totalInvoices'),
    paidCount: num('paidCount'),
    overdueCount: num('overdueCount'),
    pendingCount: num('pendingCount'),
    partiallyPaidCount: num('partiallyPaidCount'),
    failedCount: num('failedCount'),
    refundedCount: num('refundedCount'),
    totalBilledAmount: num('totalBilledAmount'),
    totalCollectedAmount: num('totalCollectedAmount'),
    totalOutstandingAmount: num('totalOutstandingAmount'),
    overdueAmount: num('overdueAmount'),
    pendingAmount: num('pendingAmount'),
    totalTaxAmount: num('totalTaxAmount'),
  };
}
