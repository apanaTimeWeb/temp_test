import type {
  AdminFinancePayment,
  AdminFinancePaymentAmountUnit,
} from '@/app/frontend_admin/admin_finance/finance_payments/types/AdminFinancePaymentsComponentTypes';
import { minorToMajor } from '@/app/frontend_admin/admin_finance/finance_payments/utils/AdminFinancePaymentsFormat';

export const DEFAULT_ADMIN_FINANCE_GST_RATE_PERCENT = 18;

export interface InvoiceCalculations {
  invoiceNumber: string;
  totalAmount: number;
  taxableAmount: number;
  gstAmount: number;
  cgst: number;
  sgst: number;
  gstRatePercent: number;
  cgstRatePercent: number;
  sgstRatePercent: number;
}

export function resolvePaymentMajorAmount(
  amount: number,
  currencyCode = 'INR',
  amountUnit: AdminFinancePaymentAmountUnit = 'major',
): number {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (amountUnit === 'minor') {
    return Number.isSafeInteger(amount) ? minorToMajor(amount, currencyCode, 'en-IN') : amount / 100;
  }
  return amount;
}

function resolveGstRatePercent(explicitRate?: number, paymentRate?: number): number {
  const candidate = explicitRate ?? paymentRate ?? DEFAULT_ADMIN_FINANCE_GST_RATE_PERCENT;
  if (!Number.isFinite(candidate) || candidate < 0 || candidate > 100) {
    return DEFAULT_ADMIN_FINANCE_GST_RATE_PERCENT;
  }
  return candidate;
}

export function calculateInvoiceAmounts(
  payment: AdminFinancePayment,
  gstRatePercent?: number,
): InvoiceCalculations {
  const invoiceNumber = `INV-${payment.receiptNumber.replace(/^(REC|RCP)-/, '')}`;
  const currencyCode = payment.currencyCode ?? 'INR';
  const totalAmount = resolvePaymentMajorAmount(payment.amount + (payment.lateFee ?? 0), currencyCode, payment.amountUnit ?? 'major');
  const fractionDigits =
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: currencyCode }).resolvedOptions().maximumFractionDigits ?? 2;
  const scale = 10 ** fractionDigits;
  const resolvedGstRate = resolveGstRatePercent(gstRatePercent, payment.gstRatePercent);
  const divisor = 1 + resolvedGstRate / 100;
  const taxableAmount = resolvedGstRate === 0 ? Math.round(totalAmount * scale) / scale : Math.round((totalAmount / divisor) * scale) / scale;
  const gstAmount = Math.round((totalAmount - taxableAmount) * scale) / scale;
  const cgst = Math.floor((gstAmount * scale) / 2) / scale;
  const sgst = Math.round((gstAmount - cgst) * scale) / scale;
  const cgstRatePercent = Math.round((resolvedGstRate / 2) * 100) / 100;
  const sgstRatePercent = Math.round((resolvedGstRate - cgstRatePercent) * 100) / 100;

  return {
    invoiceNumber,
    totalAmount,
    taxableAmount,
    gstAmount,
    cgst,
    sgst,
    gstRatePercent: resolvedGstRate,
    cgstRatePercent,
    sgstRatePercent,
  };
}

export const ADMIN_FINANCE_INVOICE_CSS = `
  @page { size: A4; margin: 15mm; }
  body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 0; padding: 20px; font-size: 13px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #059669; padding-bottom: 12px; margin-bottom: 20px; }
  .logo-area { font-size: 22px; font-weight: 800; color: #047857; }
  .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; background: #dcfce7; color: #166534; }
  .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 25px; }
  .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
  .card-title { font-size: 11px; text-transform: uppercase; font-weight: bold; color: #64748b; margin-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 25px; }
  th { background: #047857; color: #fff; padding: 10px; text-align: left; font-size: 12px; }
  td { padding: 10px; border-bottom: 1px solid #e2e8f0; }
  .totals-table { width: 280px; margin-left: auto; margin-bottom: 30px; }
  .totals-table td { padding: 6px 10px; }
  .grand-total { font-size: 16px; font-weight: 800; color: #047857; border-top: 2px solid #059669; }
  .footer { border-top: 1px solid #e2e8f0; padding-top: 15px; font-size: 11px; color: #94a3b8; text-align: center; }
`;
