// RESPONSIBILITY: Pure DTO normalization and payload mappers for billing_invoices (Strict WET).
// FLOW: useSuperadminBillingInvoices -> SuperadminBillingInvoicesMappers -> superadmin_billing_invoices.api
import type { SuperadminBillingInvoiceSample } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/types/SuperadminBillingInvoicesTypes';
import type { SuperadminCreateInvoiceFormValues } from '@/app/frontend_superadmin/superadmin_billing/billing_invoices/schemas/superadmin_billing_invoices.schema';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildInvoiceFromFormValues(
  values: SuperadminCreateInvoiceFormValues,
  selectedLibraryId: string,
): SuperadminBillingInvoiceSample {
  const taxable = Math.max(0, values.subtotal - values.discount);
  const cTax = values.taxType === 'intra' ? Math.round(taxable * 0.09) : 0;
  const sTax = values.taxType === 'intra' ? Math.round(taxable * 0.09) : 0;
  const iTax = values.taxType === 'inter' ? Math.round(taxable * 0.18) : 0;
  return {
    id: values.invoiceId.trim(),
    ...(selectedLibraryId ? { libraryId: selectedLibraryId } : {}),
    tenant: values.tenant.trim(),
    legalName: values.legalName.trim() || values.tenant.trim(),
    billingAddress: values.billingAddress.trim(),
    cityStatePin: values.cityStatePin.trim(),
    date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    dueDate: new Date(Date.now() + 10 * 86400000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    amount: taxable + cTax + sTax + iTax,
    subtotal: values.subtotal,
    discount: values.discount,
    cgst: cTax > 0 ? cTax : undefined,
    sgst: sTax > 0 ? sTax : undefined,
    igst: iTax > 0 ? iTax : undefined,
    status: values.status,
    method: values.method,
    gateway: values.method === 'Card' ? 'Stripe' : 'Razorpay',
    gst: values.gst.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    contact: 'Finance Manager',
    planName: `${values.billingCycle} Platform SaaS Subscription`,
    billingCycle: values.billingCycle,
    webhookVerified: true,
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
  return {
    ...(r as unknown as SuperadminBillingInvoiceSample),
    id: displayId,
    backendId: rawId || displayId,
    invoiceNumber: invoiceNumber || undefined,
    gateway,
  };
}

export function toCreateInvoicePayload(inv: SuperadminBillingInvoiceSample): Record<string, unknown> {
  const isUuid = typeof inv.libraryId === 'string' && UUID_REGEX.test(inv.libraryId.trim());
  const cycleRaw = String(inv.billingCycle ?? '');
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
    taxType: (inv.igst ?? 0) > 0 ? 'inter' : 'intra',
    method: inv.method || 'UPI',
    status: inv.status || 'Pending',
    billingCycle: cycleRaw === 'Annual' || cycleRaw === 'Yearly' ? 'Annual' : 'Monthly',
    ...(inv.email ? { email: inv.email } : {}),
    ...(inv.phone ? { phone: inv.phone } : {}),
    ...(inv.gateway ? { gateway: inv.gateway } : {}),
  };
}
