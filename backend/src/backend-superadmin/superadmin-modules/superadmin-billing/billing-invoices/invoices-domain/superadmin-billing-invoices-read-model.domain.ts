// RESPONSIBILITY: Framework-free domain rules for billing-invoices using exact integer paise (minor-unit) arithmetic (Rule 7, Rule 25).
// FLOW: Services & Mappers -> superadmin-billing-invoices-read-model.domain.ts

import { SUPERADMIN_BILLING_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';

import type {
  SuperadminBillingInvoiceRecord,
  SuperadminBillingInvoicesKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export function toMinorPaise(amount: number): bigint {
  if (!Number.isFinite(amount)) return 0n;
  return BigInt(Math.round(amount * 100));
}

export function fromMinorPaise(minor: bigint): number {
  return Number(minor) / 100;
}

export function subtractAmountsExact(left: number, right: number): number {
  const diff = toMinorPaise(left) - toMinorPaise(right);
  return fromMinorPaise(diff > 0n ? diff : 0n);
}

function applyBasisPoints(minor: bigint, percent: number): bigint {
  const bps = BigInt(Math.round(percent * 100));
  return (minor * bps + 5000n) / 10000n;
}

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
  const rawTaxable = toMinorPaise(input.subtotal) - toMinorPaise(input.discount);
  const taxableMinor = rawTaxable > 0n ? rawTaxable : 0n;

  if (input.taxType === 'intra') {
    const cgstMinor = applyBasisPoints(taxableMinor, SUPERADMIN_BILLING_INVOICES_LIMITS.CGST_RATE);
    const sgstMinor = applyBasisPoints(taxableMinor, SUPERADMIN_BILLING_INVOICES_LIMITS.SGST_RATE);
    return {
      taxableAmount: fromMinorPaise(taxableMinor),
      cgst: fromMinorPaise(cgstMinor),
      sgst: fromMinorPaise(sgstMinor),
      igst: 0,
      totalAmount: fromMinorPaise(taxableMinor + cgstMinor + sgstMinor),
    };
  }

  const igstMinor = applyBasisPoints(taxableMinor, SUPERADMIN_BILLING_INVOICES_LIMITS.IGST_RATE);
  return {
    taxableAmount: fromMinorPaise(taxableMinor),
    cgst: 0,
    sgst: 0,
    igst: fromMinorPaise(igstMinor),
    totalAmount: fromMinorPaise(taxableMinor + igstMinor),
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
  let totalBilledMinor = 0n;
  let totalCollectedMinor = 0n;
  let totalOutstandingMinor = 0n;
  let overdueMinor = 0n;
  let pendingMinor = 0n;
  let totalTaxMinor = 0n;

  for (const inv of records) {
    if (inv.status === 'Paid') paidCount += 1;
    else if (inv.status === 'Overdue') {
      overdueCount += 1;
      overdueMinor += toMinorPaise(inv.balanceDue);
    } else if (inv.status === 'Pending') {
      pendingCount += 1;
      pendingMinor += toMinorPaise(inv.balanceDue);
    } else if (inv.status === 'Partially Paid') partiallyPaidCount += 1;
    else if (inv.status === 'Failed') {
      failedCount += 1;
      overdueMinor += toMinorPaise(inv.balanceDue);
    } else if (inv.status === 'Refunded') refundedCount += 1;

    totalBilledMinor += toMinorPaise(inv.amount);
    totalCollectedMinor += toMinorPaise(inv.paidAmount);
    totalOutstandingMinor += toMinorPaise(inv.balanceDue);
    totalTaxMinor += toMinorPaise(inv.cgst) + toMinorPaise(inv.sgst) + toMinorPaise(inv.igst);
  }

  return Object.freeze({
    totalInvoices: records.length,
    paidCount,
    overdueCount,
    pendingCount,
    partiallyPaidCount,
    failedCount,
    refundedCount,
    totalBilledAmount: fromMinorPaise(totalBilledMinor),
    totalCollectedAmount: fromMinorPaise(totalCollectedMinor),
    totalOutstandingAmount: fromMinorPaise(totalOutstandingMinor),
    overdueAmount: fromMinorPaise(overdueMinor),
    pendingAmount: fromMinorPaise(pendingMinor),
    totalTaxAmount: fromMinorPaise(totalTaxMinor),
  });
}
