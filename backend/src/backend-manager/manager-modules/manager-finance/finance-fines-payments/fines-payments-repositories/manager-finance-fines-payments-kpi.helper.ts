// RESPONSIBILITY: Parameterized full-scope time-horizon KPI and tab-count queries for manager_fines & admin_payments using BigInt minor units.
// FLOW: ManagerFinanceFinesPaymentsService -> manager-finance-fines-payments-kpi.helper.ts -> PostgreSQL

import {
  fineMinorToSafeNumber,
  parseSafeFineMinor,
} from '@/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-mappers/manager-finance-fines-payments.mapper.js';

import type { EntityManager } from 'typeorm';

export interface ManagerFinesPaymentModeTotals {
  upiMinor: number;
  cashMinor: number;
  cardBankMinor: number;
  totalMinor: number;
  receiptCount: number;
}

export interface ManagerFinesKpisResult {
  todaysCollectionMinor: number;
  totalPendingFinesMinor: number;
  overdueFinesMinor: number;
  lostKeyChargesMinor: number;
  damageChargesMinor: number;
  pendingCount: number;
  partiallyPaidCount: number;
  paidCount: number;
  receiptsCount: number;
  paymentModeTotals: ManagerFinesPaymentModeTotals;
}

export interface ManagerFinesKpisFilters {
  readonly branchId?: string;
  readonly timeHorizon?: 'all' | 'today' | 'this_week' | 'this_month' | 'custom';
  readonly fromDate?: string;
  readonly toDate?: string;
  readonly search?: string;
  readonly businessDate: string;
}

export function appendFineHorizonSql(
  dateExpr: string,
  params: unknown[],
  filters: Pick<ManagerFinesKpisFilters, 'timeHorizon' | 'fromDate' | 'toDate' | 'businessDate'>,
): string {
  const horizon = filters.timeHorizon ?? 'all';
  if (horizon === 'today') {
    params.push(filters.businessDate);
    return ` AND (${dateExpr})::date = $${params.length}::date`;
  }
  if (horizon === 'this_week') {
    params.push(filters.businessDate);
    const ref = `$${params.length}::date`;
    return ` AND (${dateExpr})::date >= date_trunc('week', ${ref})::date AND (${dateExpr})::date < (date_trunc('week', ${ref})::date + INTERVAL '7 days')::date`;
  }
  if (horizon === 'this_month') {
    params.push(filters.businessDate);
    const ref = `$${params.length}::date`;
    return ` AND (${dateExpr})::date >= date_trunc('month', ${ref})::date AND (${dateExpr})::date < (date_trunc('month', ${ref})::date + INTERVAL '1 month')::date`;
  }
  if (horizon === 'custom') {
    if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) {
      return ' AND FALSE';
    }
    let sql = '';
    if (filters.fromDate) {
      params.push(filters.fromDate);
      sql += ` AND (${dateExpr})::date >= $${params.length}::date`;
    }
    if (filters.toDate) {
      params.push(filters.toDate);
      sql += ` AND (${dateExpr})::date <= $${params.length}::date`;
    }
    return sql;
  }
  return '';
}

function buildFineBaseWhere(params: unknown[], filters: ManagerFinesKpisFilters): string {
  let where = `f.library_id = $1::uuid AND f.deleted_at IS NULL`;
  if (filters.branchId) {
    params.push(filters.branchId);
    where += ` AND f.branch_id = $${params.length}::uuid`;
  }
  if (filters.search) {
    const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
    params.push(`%${escaped}%`);
    where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR m.member_code ILIKE $${params.length} ESCAPE '\\' OR COALESCE(p.receipt_number, '') ILIKE $${params.length} ESCAPE '\\')`;
  }
  return where;
}

/**
 * Computes full-scope tenant/branch KPI sums (BigInt minor units) and tab counts for fines & payments.
 */
export async function queryManagerFinesKpis(
  manager: EntityManager,
  libraryId: string,
  filters: ManagerFinesKpisFilters,
): Promise<ManagerFinesKpisResult> {
  const openParams: unknown[] = [libraryId];
  const openWhere = buildFineBaseWhere(openParams, filters) + appendFineHorizonSql('f.due_date', openParams, filters);

  const paidParams: unknown[] = [libraryId];
  const paidWhere = buildFineBaseWhere(paidParams, filters) + appendFineHorizonSql('COALESCE(f.paid_at::date, f.due_date)', paidParams, filters);

  const payParams: unknown[] = [libraryId];
  let payWhere = `p.library_id = $1::uuid AND p.deleted_at IS NULL`;
  if (filters.branchId) {
    payParams.push(filters.branchId);
    payWhere += ` AND p.branch_id = $${payParams.length}::uuid`;
  }
  if (filters.search) {
    const escaped = filters.search.replace(/[%_\\]/g, '\\$&');
    payParams.push(`%${escaped}%`);
    payWhere += ` AND (COALESCE(p.receipt_number, '') ILIKE $${payParams.length} ESCAPE '\\' OR COALESCE(m.name, '') ILIKE $${payParams.length} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${payParams.length} ESCAPE '\\')`;
  }
  payWhere += appendFineHorizonSql('p.payment_date', payParams, filters);

  const fineJoins = `
    FROM public.manager_fines f
    JOIN public.admin_members m ON m.id = f.member_id AND m.library_id = f.library_id AND m.branch_id = f.branch_id AND m.deleted_at IS NULL
    LEFT JOIN public.admin_payments p ON p.id = f.payment_id AND p.library_id = f.library_id AND p.branch_id = f.branch_id AND p.deleted_at IS NULL`;
  const remExpr = `GREATEST(0, f.amount_minor - f.waived_minor - COALESCE(f.paid_minor, 0))`;
  const openCond = `f.status::text IN ('PENDING', 'PARTIAL', 'OVERDUE')`;
  const payAmtExpr = `GREATEST(0, COALESCE(p.amount_minor, 0) + COALESCE(p.late_fee_minor, 0))`;
  const paidPayCond = `p.status::text IN ('PAID', 'COMPLETED')`;

  const [openRows, paidRows, payRows] = await Promise.all([
    manager.query(
      `SELECT COALESCE(SUM(${remExpr}) FILTER (WHERE ${openCond}), 0)::bigint::text AS "totalPending",
              COALESCE(SUM(${remExpr}) FILTER (WHERE ${openCond} AND (f.fine_type::text = 'LATE_FEE' OR f.status::text = 'OVERDUE' OR COALESCE(f.days_overdue, 0) > 0)), 0)::bigint::text AS "overdue",
              COALESCE(SUM(${remExpr}) FILTER (WHERE ${openCond} AND f.fine_type::text = 'LOST_KEY'), 0)::bigint::text AS "lostKey",
              COALESCE(SUM(${remExpr}) FILTER (WHERE ${openCond} AND f.fine_type::text = 'DAMAGE'), 0)::bigint::text AS "damage",
              COUNT(*) FILTER (WHERE f.status::text IN ('PENDING', 'OVERDUE'))::int AS "pendingCount",
              COUNT(*) FILTER (WHERE f.status::text = 'PARTIAL')::int AS "partiallyPaidCount"
         ${fineJoins} WHERE ${openWhere}`,
      openParams,
    ) as Promise<Array<{ totalPending: string; overdue: string; lostKey: string; damage: string; pendingCount: number; partiallyPaidCount: number }>>,
    manager.query(
      `SELECT COUNT(*) FILTER (WHERE f.status::text = 'PAID')::int AS "paidCount"
         ${fineJoins} WHERE ${paidWhere}`,
      paidParams,
    ) as Promise<Array<{ paidCount: number }>>,
    manager.query(
      `SELECT COALESCE(SUM(${payAmtExpr}) FILTER (WHERE ${paidPayCond}), 0)::bigint::text AS "collected",
              COALESCE(SUM(${payAmtExpr}) FILTER (WHERE ${paidPayCond} AND UPPER(COALESCE(p.mode::text, '')) = 'UPI'), 0)::bigint::text AS "upiCollected",
              COALESCE(SUM(${payAmtExpr}) FILTER (WHERE ${paidPayCond} AND UPPER(COALESCE(p.mode::text, '')) = 'CASH'), 0)::bigint::text AS "cashCollected",
              COALESCE(SUM(${payAmtExpr}) FILTER (WHERE ${paidPayCond} AND UPPER(COALESCE(p.mode::text, '')) IN ('CARD', 'BANK', 'BANK_TRANSFER')), 0)::bigint::text AS "cardBankCollected",
              COUNT(*) FILTER (WHERE ${paidPayCond})::int AS "paidReceiptsCount",
              COUNT(*)::int AS "receiptsCount"
         FROM public.admin_payments p
         LEFT JOIN public.admin_members m ON m.id = p.member_id AND m.library_id = p.library_id AND m.branch_id = p.branch_id AND m.deleted_at IS NULL
        WHERE ${payWhere}`,
      payParams,
    ) as Promise<Array<{ collected: string; upiCollected?: string; cashCollected?: string; cardBankCollected?: string; paidReceiptsCount?: number; receiptsCount: number }>>,
  ]);

  const o = openRows[0];
  const pr = payRows[0];
  const totalCollectedMinor = fineMinorToSafeNumber(parseSafeFineMinor(pr?.collected ?? '0', 'todaysCollectionMinor'), 'todaysCollectionMinor');
  const upiMinor = fineMinorToSafeNumber(parseSafeFineMinor(pr?.upiCollected ?? '0', 'upiMinor'), 'upiMinor');
  const cashMinor = fineMinorToSafeNumber(parseSafeFineMinor(pr?.cashCollected ?? '0', 'cashMinor'), 'cashMinor');
  const cardBankMinor = fineMinorToSafeNumber(parseSafeFineMinor(pr?.cardBankCollected ?? '0', 'cardBankMinor'), 'cardBankMinor');
  return {
    todaysCollectionMinor: totalCollectedMinor,
    totalPendingFinesMinor: fineMinorToSafeNumber(parseSafeFineMinor(o?.totalPending ?? '0', 'totalPendingFinesMinor'), 'totalPendingFinesMinor'),
    overdueFinesMinor: fineMinorToSafeNumber(parseSafeFineMinor(o?.overdue ?? '0', 'overdueFinesMinor'), 'overdueFinesMinor'),
    lostKeyChargesMinor: fineMinorToSafeNumber(parseSafeFineMinor(o?.lostKey ?? '0', 'lostKeyChargesMinor'), 'lostKeyChargesMinor'),
    damageChargesMinor: fineMinorToSafeNumber(parseSafeFineMinor(o?.damage ?? '0', 'damageChargesMinor'), 'damageChargesMinor'),
    pendingCount: Number(o?.pendingCount ?? 0),
    partiallyPaidCount: Number(o?.partiallyPaidCount ?? 0),
    paidCount: Number(paidRows[0]?.paidCount ?? 0),
    receiptsCount: Number(pr?.receiptsCount ?? 0),
    paymentModeTotals: {
      upiMinor,
      cashMinor,
      cardBankMinor,
      totalMinor: totalCollectedMinor,
      receiptCount: Number(pr?.paidReceiptsCount ?? pr?.receiptsCount ?? 0),
    },
  };
}
