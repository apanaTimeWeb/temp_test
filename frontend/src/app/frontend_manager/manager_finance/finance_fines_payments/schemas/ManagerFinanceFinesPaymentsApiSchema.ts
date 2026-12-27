import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type {
  PaymentHistoryRow,
  PendingFineRow,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/types/ManagerFinanceFinesPaymentsComponentTypes';
import { z } from 'zod';

const PendingFineRowSchema = z.object({
  id: z.string(),
  member: z.string(),
  type: z.string(),
  amount: z.coerce.number(),
  status: z.string(),
  date: z.string(),
  addToRenewal: z.boolean().optional(),
}).strict();

const PaymentHistoryRowSchema = z.object({
  id: z.string(),
  receipt: z.string().optional(),
  member: z.string(),
  type: z.string(),
  amount: z.coerce.number(),
  mode: z.string(),
  date: z.string(),
  collectedBy: z.string(),
}).strict();

const ReceiptRecordSchema = z.object({
  id: z.string(),
  receiptNumber: z.string(),
  txnId: z.string(),
  member: z.string(),
  phone: z.string(),
  email: z.string().optional().default(''),
  plan: z.string(),
  amount: z.coerce.number(),
  lateFee: z.coerce.number().optional().default(0),
  mode: z.string(),
  date: z.string(),
  collectedBy: z.string(),
  status: z.string().optional().default('Valid'),
}).strict();

export const ManagerFinanceFineDomainSchema = z.object({
  id: z.string(),
  branchId: z.string().optional().default(''),
  memberId: z.string().optional().default(''),
  smartId: z.string().optional().default(''),
  studentName: z.string().optional().default(''),
  phone: z.string().nullable().optional().default(null),
  email: z.string().nullable().optional().default(null),
  planName: z.string().nullable().optional().default(null),
  paymentId: z.string().nullable().optional().default(null),
  receiptNumber: z.string().nullable().optional().default(null),
  txnId: z.string().nullable().optional().default(null),
  paymentMode: z.string().nullable().optional().default(null),
  collectedBy: z.string().nullable().optional().default(null),
  fineType: z.string().optional().default('Late Fee'),
  amountMinor: z.coerce.number().optional().default(0),
  waivedMinor: z.coerce.number().optional().default(0),
  paidMinor: z.coerce.number().optional().default(0),
  currency: z.string().optional().default('INR'),
  daysOverdue: z.coerce.number().optional().default(0),
  dueDate: z.string().nullable().optional().default(null),
  waiveReason: z.string().nullable().optional().default(null),
  status: z.string().optional().default('Pending'),
  paidAt: z.string().nullable().optional().default(null),
  addToRenewal: z.boolean().optional().default(false),
}).strict();

function formatModeLabel(mode: string | null | undefined): string {
  const normalized = String(mode ?? 'CASH').trim().toUpperCase();
  if (normalized === 'UPI') return 'UPI';
  if (normalized === 'CARD') return 'Card';
  if (normalized === 'BANK_TRANSFER' || normalized === 'BANK') return 'Bank Transfer';
  if (normalized === 'CHEQUE') return 'Cheque';
  return 'Cash';
}

export interface ManagerFinanceFinesPaymentsPayload {
  pendingFines: PendingFineRow[];
  paymentHistory: PaymentHistoryRow[];
  receipts: ManagerReceiptRecord[];
}

const ObjectEnvelopeSchema = z.object({
  pendingFines: z.array(PendingFineRowSchema).optional().default([]),
  paymentHistory: z.array(PaymentHistoryRowSchema).optional().default([]),
  receipts: z.array(ReceiptRecordSchema).optional().default([]),
}).strict();

export const ManagerFinanceFinesPaymentsListSchema = z
  .union([
    z.array(ManagerFinanceFineDomainSchema),
    ObjectEnvelopeSchema,
  ])
  .transform((payload): ManagerFinanceFinesPaymentsPayload => {
    if (!Array.isArray(payload)) {
      return {
        pendingFines: payload.pendingFines as PendingFineRow[],
        paymentHistory: payload.paymentHistory as PaymentHistoryRow[],
        receipts: payload.receipts as ManagerReceiptRecord[],
      };
    }

    const pendingFines: PendingFineRow[] = [];
    const paymentHistory: PaymentHistoryRow[] = [];
    const receipts: ManagerReceiptRecord[] = [];

    for (const row of payload) {
      const normalizedStatus = row.status.toUpperCase();
      if (normalizedStatus === 'PAID' || normalizedStatus === 'COLLECTED') {
        const dateStr = row.paidAt ?? row.dueDate ?? '';
        const modeLabel = formatModeLabel(row.paymentMode);
        const receiptNum = row.receiptNumber ?? row.paymentId ?? row.id;
        const collectedByLabel = row.collectedBy ?? 'Manager';
        const netAmount = Math.max(0, row.amountMinor - row.waivedMinor);
        paymentHistory.push({
          id: row.id,
          receipt: receiptNum,
          member: row.studentName,
          type: row.fineType,
          amount: netAmount,
          mode: modeLabel,
          date: dateStr,
          collectedBy: collectedByLabel,
        });
        receipts.push({
          id: row.paymentId ?? row.id,
          receiptNumber: receiptNum,
          txnId: row.txnId ?? row.paymentId ?? row.id,
          member: row.studentName,
          phone: row.phone ?? '',
          email: row.email ?? '',
          plan: row.planName ?? row.fineType,
          amount: netAmount,
          lateFee: row.fineType.toUpperCase().includes('LATE') ? netAmount : 0,
          mode: modeLabel,
          date: dateStr,
          collectedBy: collectedByLabel,
          status: 'Valid',
        });
      } else if (normalizedStatus !== 'WAIVED') {
        const remaining = Math.max(0, row.amountMinor - row.waivedMinor - row.paidMinor);
        pendingFines.push({
          id: row.id,
          member: row.studentName,
          type: row.fineType,
          amount: remaining,
          status: normalizedStatus === 'PARTIAL' ? 'Partially Paid' : 'Pending',
          date: row.dueDate ?? '',
          addToRenewal: Boolean(row.addToRenewal),
        });
      }
    }

    return { pendingFines, paymentHistory, receipts };
  });

export const ManagerFinanceFinesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).strict();

export const ManagerFinanceFinesPaymentModeTotalsSchema = z.object({
  upiMinor: z.coerce.number(),
  cashMinor: z.coerce.number(),
  cardBankMinor: z.coerce.number(),
  totalMinor: z.coerce.number(),
  receiptCount: z.coerce.number(),
}).strict();

export const ManagerFinanceFinesKpisSchema = z.object({
  todaysCollectionMinor: z.coerce.number(),
  totalPendingFinesMinor: z.coerce.number(),
  overdueFinesMinor: z.coerce.number(),
  lostKeyChargesMinor: z.coerce.number(),
  damageChargesMinor: z.coerce.number(),
  pendingCount: z.coerce.number(),
  partiallyPaidCount: z.coerce.number(),
  paidCount: z.coerce.number(),
  receiptsCount: z.coerce.number(),
  paymentModeTotals: ManagerFinanceFinesPaymentModeTotalsSchema.optional(),
}).strict();

export type ManagerFinanceFineDomainRecord = z.infer<typeof ManagerFinanceFineDomainSchema>;
export type ManagerFinanceFinesExportCsvResult = z.infer<typeof ManagerFinanceFinesExportCsvSchema>;
export type ManagerFinanceFinesPaymentModeTotals = z.infer<typeof ManagerFinanceFinesPaymentModeTotalsSchema>;
export type ManagerFinanceFinesKpisResult = z.infer<typeof ManagerFinanceFinesKpisSchema>;
