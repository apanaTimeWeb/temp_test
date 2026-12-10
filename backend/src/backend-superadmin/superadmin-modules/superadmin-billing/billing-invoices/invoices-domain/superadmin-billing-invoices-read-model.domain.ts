// RESPONSIBILITY: Framework-free domain rules/models for billing-invoices (read model).
// FLOW: SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesResponseMapper -> superadmin-billing-invoices-read-model.domain.ts

import { SUPERADMIN_BILLING_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';

import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export function computeGstSplit(input: {
  subtotal: number;
  discount: number;
  taxType: 'intra' | 'inter';
}): {
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
} {
  const taxableAmount = Math.max(0, Math.round((input.subtotal - input.discount) * 100) / 100);
  if (input.taxType === 'intra') {
    const cgst =
      Math.round(taxableAmount * (SUPERADMIN_BILLING_INVOICES_LIMITS.CGST_RATE / 100) * 100) / 100;
    const sgst =
      Math.round(taxableAmount * (SUPERADMIN_BILLING_INVOICES_LIMITS.SGST_RATE / 100) * 100) / 100;
    return {
      taxableAmount,
      cgst,
      sgst,
      igst: 0,
      totalAmount: Math.round((taxableAmount + cgst + sgst) * 100) / 100,
    };
  }
  const igst =
    Math.round(taxableAmount * (SUPERADMIN_BILLING_INVOICES_LIMITS.IGST_RATE / 100) * 100) / 100;
  return {
    taxableAmount,
    cgst: 0,
    sgst: 0,
    igst,
    totalAmount: Math.round((taxableAmount + igst) * 100) / 100,
  };
}

export function computeBillingInvoicesKpiSummary(
  records: readonly SuperadminBillingInvoiceRecord[],
): SuperadminBillingInvoicesKpiSummary {
  let paidCount = 0;
  let overdueCount = 0;
  let pendingCount = 0;
  let partiallyPaidCount = 0;
  let failedCount = 0;
  let refundedCount = 0;
  let totalBilledAmount = 0;
  let totalCollectedAmount = 0;
  let totalOutstandingAmount = 0;
  let totalTaxAmount = 0;

  for (const inv of records) {
    if (inv.status === 'Paid') paidCount += 1;
    else if (inv.status === 'Overdue') overdueCount += 1;
    else if (inv.status === 'Pending') pendingCount += 1;
    else if (inv.status === 'Partially Paid') partiallyPaidCount += 1;
    else if (inv.status === 'Failed') failedCount += 1;
    else if (inv.status === 'Refunded') refundedCount += 1;

    totalBilledAmount += inv.amount;
    totalCollectedAmount += inv.paidAmount;
    totalOutstandingAmount += inv.balanceDue;
    totalTaxAmount += inv.cgst + inv.sgst + inv.igst;
  }

  return Object.freeze({
    totalInvoices: records.length,
    paidCount,
    overdueCount,
    pendingCount,
    partiallyPaidCount,
    failedCount,
    refundedCount,
    totalBilledAmount: Math.round(totalBilledAmount * 100) / 100,
    totalCollectedAmount: Math.round(totalCollectedAmount * 100) / 100,
    totalOutstandingAmount: Math.round(totalOutstandingAmount * 100) / 100,
    totalTaxAmount: Math.round(totalTaxAmount * 100) / 100,
  });
}
