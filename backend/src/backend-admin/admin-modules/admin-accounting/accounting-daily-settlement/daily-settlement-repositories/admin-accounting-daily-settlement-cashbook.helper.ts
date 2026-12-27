// RESPONSIBILITY: Derives server-verified daily cashbook totals including cash deposits and cash refunds (S15 #3 parity).
// FLOW: admin-accounting-daily-settlement-read.repository.ts -> queryServerCashbookSummary -> PostgreSQL

import {
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY,
  ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';

import type { EntityManager } from 'typeorm';
import type { AdminAccountingServerCashbookSummary } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

export async function queryServerCashbookSummary(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  settlementDate: string,
  currency: string,
  client: {
    openingCashMinor: string | number;
    cashCollectedMinor: string | number;
    expensesPaidMinor: string | number;
    actualHandoverCashMinor: string | number;
  },
): Promise<AdminAccountingServerCashbookSummary> {
  const resolvedCurrency = (currency || ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_CURRENCY).trim().toUpperCase();
  const [tzRows, payRows, expRows, depRows, refRows] = await Promise.all([
    manager.query(
      `SELECT COALESCE((SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), $2::text) AS tz`,
      [libraryId, ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE],
    ) as Promise<Array<{ tz?: string | null }>>,
    manager.query(
      `SELECT
         COUNT(*)::int AS payment_count,
         COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode::text) = 'CASH'), 0)::text AS cash_collected_minor,
         COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode::text) = 'UPI'), 0)::text AS upi_collected_minor,
         COALESCE(SUM(p.amount_minor + COALESCE(p.late_fee_minor, 0)) FILTER (WHERE UPPER(p.mode::text) IN ('UPI', 'CARD', 'BANK')), 0)::text AS digital_collected_minor
       FROM public.admin_payments p
       WHERE p.library_id = $1::uuid AND p.branch_id = $2::uuid
         AND p.payment_date = $3::date AND UPPER(p.currency) = $4::text
         AND p.status::text IN ('PAID', 'COMPLETED') AND p.deleted_at IS NULL`,
      [libraryId, branchId, settlementDate, resolvedCurrency],
    ) as Promise<Array<{ payment_count?: number; cash_collected_minor?: string; upi_collected_minor?: string; digital_collected_minor?: string }>>,
    manager.query(
      `SELECT
         COUNT(*)::int AS expense_count,
         COALESCE(SUM(e.amount_minor), 0)::text AS cash_expenses_minor
       FROM public.admin_expenses e
       WHERE e.library_id = $1::uuid AND e.branch_id = $2::uuid
         AND e.expense_date = $3::date AND UPPER(e.currency) = $4::text
         AND UPPER(e.mode::text) = 'CASH' AND e.status::text = 'APPROVED' AND e.deleted_at IS NULL`,
      [libraryId, branchId, settlementDate, resolvedCurrency],
    ) as Promise<Array<{ expense_count?: number; cash_expenses_minor?: string }>>,
    manager.query(
      `SELECT
         COUNT(*)::int AS deposit_count,
         COALESCE(SUM(d.deposit_amount_minor) FILTER (WHERE UPPER(COALESCE(d.mode, 'CASH')) = 'CASH'), 0)::text AS cash_deposits_minor,
         COALESCE(SUM(d.deposit_amount_minor) FILTER (WHERE UPPER(COALESCE(d.mode, 'CASH')) = 'UPI'), 0)::text AS upi_deposits_minor,
         COALESCE(SUM(d.deposit_amount_minor) FILTER (WHERE UPPER(COALESCE(d.mode, 'CASH')) IN ('UPI', 'CARD', 'BANK', 'BANK_TRANSFER')), 0)::text AS digital_deposits_minor
         FROM public.admin_security_deposits d
        WHERE d.library_id = $1::uuid AND d.branch_id = $2::uuid
          AND d.collected_date = $3::date AND UPPER(d.currency) = $4::text
          AND d.deleted_at IS NULL`,
      [libraryId, branchId, settlementDate, resolvedCurrency],
    ) as Promise<Array<{ deposit_count?: number; cash_deposits_minor?: string; upi_deposits_minor?: string; digital_deposits_minor?: string }>>,
    manager.query(
      `SELECT COUNT(*)::int AS refund_count, COALESCE(SUM(r.refund_amount_minor), 0)::text AS cash_refunds_minor
         FROM public.admin_refunds r
        WHERE r.library_id = $1::uuid AND r.branch_id = $2::uuid
          AND r.processed_date = $3::date AND UPPER(r.currency) = $4::text
          AND UPPER(COALESCE(r.payment_method, 'CASH')::text) = 'CASH'
          AND r.status::text IN ('PROCESSED', 'DISBURSED') AND r.deleted_at IS NULL`,
      [libraryId, branchId, settlementDate, resolvedCurrency],
    ) as Promise<Array<{ refund_count?: number; cash_refunds_minor?: string }>>,
  ]);

  const cashCollectedMinor = BigInt(payRows[0]?.cash_collected_minor ?? '0') + BigInt(depRows[0]?.cash_deposits_minor ?? '0');
  const upiCollectedMinor = BigInt(payRows[0]?.upi_collected_minor ?? '0') + BigInt(depRows[0]?.upi_deposits_minor ?? '0');
  const digitalCollectedMinor = BigInt(payRows[0]?.digital_collected_minor ?? '0') + BigInt(depRows[0]?.digital_deposits_minor ?? '0');
  const cashExpensesMinor = BigInt(expRows[0]?.cash_expenses_minor ?? '0') + BigInt(refRows[0]?.cash_refunds_minor ?? '0');
  const paymentCount = Number(payRows[0]?.payment_count ?? 0) + Number(depRows[0]?.deposit_count ?? 0);
  const expenseCount = Number(expRows[0]?.expense_count ?? 0) + Number(refRows[0]?.refund_count ?? 0);
  const expectedClosing = BigInt(client.openingCashMinor) + cashCollectedMinor - cashExpensesMinor;
  const difference = BigInt(client.actualHandoverCashMinor) - expectedClosing;
  return {
    settlementDate,
    timezone: tzRows[0]?.tz?.trim() || ADMIN_ACCOUNTING_SETTLEMENT_DEFAULT_TIMEZONE,
    currency: resolvedCurrency,
    cashCollectedMinor: cashCollectedMinor.toString(),
    upiCollectedMinor: upiCollectedMinor.toString(),
    digitalCollectedMinor: digitalCollectedMinor.toString(),
    cashExpensesMinor: cashExpensesMinor.toString(),
    expectedClosingCashMinor: expectedClosing.toString(),
    differenceMinor: difference.toString(),
    cashVarianceMinor: (BigInt(client.cashCollectedMinor) - cashCollectedMinor).toString(),
    expensesVarianceMinor: (BigInt(client.expensesPaidMinor) - cashExpensesMinor).toString(),
    paymentCount,
    expenseCount,
    hasServerRecords: paymentCount > 0 || expenseCount > 0,
  };
}
