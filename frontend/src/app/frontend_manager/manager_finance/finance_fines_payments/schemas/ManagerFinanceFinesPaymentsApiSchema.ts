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
}).passthrough();

const PaymentHistoryRowSchema = z.object({
  id: z.string(),
  receipt: z.string().optional(),
  member: z.string(),
  type: z.string(),
  amount: z.coerce.number(),
  mode: z.string(),
  date: z.string(),
  collectedBy: z.string(),
}).passthrough();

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
}).passthrough();

export const ManagerFinanceFineDomainSchema = z.object({
  id: z.string(),
  branchId: z.string().optional().default(''),
  memberId: z.string().optional().default(''),
  smartId: z.string().optional().default(''),
  studentName: z.string().optional().default(''),
  paymentId: z.string().nullable().optional().default(null),
  fineType: z.string().optional().default('Late Fee'),
  amountMinor: z.coerce.number().optional().default(0),
  waivedMinor: z.coerce.number().optional().default(0),
  currency: z.string().optional().default('INR'),
  daysOverdue: z.coerce.number().optional().default(0),
  dueDate: z.string().nullable().optional().default(null),
  waiveReason: z.string().nullable().optional().default(null),
  status: z.string().optional().default('Pending'),
  paidAt: z.string().nullable().optional().default(null),
}).passthrough();

export interface ManagerFinanceFinesPaymentsPayload {
  pendingFines: PendingFineRow[];
  paymentHistory: PaymentHistoryRow[];
  receipts: ManagerReceiptRecord[];
}

const ObjectEnvelopeSchema = z.object({
  pendingFines: z.array(PendingFineRowSchema).optional().default([]),
  paymentHistory: z.array(PaymentHistoryRowSchema).optional().default([]),
  receipts: z.array(ReceiptRecordSchema).optional().default([]),
}).passthrough();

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
        paymentHistory.push({
          id: row.id,
          receipt: row.paymentId ?? row.id,
          member: row.studentName,
          type: row.fineType,
          amount: row.amountMinor,
          mode: 'Cash',
          date: dateStr,
          collectedBy: 'Manager',
        });
      } else if (normalizedStatus !== 'WAIVED') {
        pendingFines.push({
          id: row.id,
          member: row.studentName,
          type: row.fineType,
          amount: Math.max(0, row.amountMinor - row.waivedMinor),
          status: normalizedStatus === 'PARTIAL' ? 'Partially Paid' : 'Pending',
          date: row.dueDate ?? '',
        });
      }
    }

    return { pendingFines, paymentHistory, receipts };
  });

export const ManagerFinanceFinesExportCsvSchema = z.object({
  filename: z.string(),
  csv: z.string(),
  count: z.coerce.number(),
}).passthrough();

export type ManagerFinanceFineDomainRecord = z.infer<typeof ManagerFinanceFineDomainSchema>;
export type ManagerFinanceFinesExportCsvResult = z.infer<typeof ManagerFinanceFinesExportCsvSchema>;
