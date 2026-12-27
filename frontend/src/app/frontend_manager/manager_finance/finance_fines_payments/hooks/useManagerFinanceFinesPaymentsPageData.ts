'use client';
// DATA FLOW: Tenant scope (library/branch/user) -> TanStack Query v5 fines, ledger & full-scope KPIs -> finance_fines_payments.api -> backend.

import { fetchManagerFinesKpis, fetchManagerFinesPayments, fetchManagerPaymentsLedger } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.query_keys';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import { FinesPaymentsRequestError, useManagerFinanceFinesPaymentsMutations } from '@/app/frontend_manager/manager_finance/finance_fines_payments/hooks/useManagerFinanceFinesPaymentsMutations';
import type { PaymentHistoryRow, PendingFineRow } from '@/app/frontend_manager/manager_finance/finance_fines_payments/types/ManagerFinanceFinesPaymentsComponentTypes';
import { resolveFinesErrorKey } from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsFormatting';
import { buildFinesDashboardKpis, getTimeHorizonLabel, isDateInTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics';
import { getCurrentUser } from '@/lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_PENDING: PendingFineRow[] = []; const EMPTY_HISTORY: PaymentHistoryRow[] = []; const EMPTY_RECEIPTS: ManagerReceiptRecord[] = [];
export { FinesPaymentsRequestError };

export interface UseManagerFinanceFinesPaymentsPageDataParams {
  formatCurrency: (n: number) => string; activeTab: string; tableSearchQuery: string; fineTypeFilter: string;
  historyModeFilter: string; receiptModeFilter: string; tManagerUi: (k: string) => string; libraryId?: string;
}

export function useManagerFinanceFinesPaymentsPageData(params: UseManagerFinanceFinesPaymentsPageDataParams) {
  const { formatCurrency, activeTab, tableSearchQuery, fineTypeFilter, historyModeFilter, receiptModeFilter, tManagerUi, libraryId } = params;
  const tErrors = useTranslations('manager.manager_fines_payments.errors');
  const currentUser = getCurrentUser('manager');
  const [timeHorizon, setTimeHorizon] = useState<ManagerFinanceTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState(''); const [customEndDate, setCustomEndDate] = useState('');
  const [page, setPage] = useState(1); const [pageSize, setPageSize] = useState(25);

  const resolveError = useCallback(
    (err: unknown, fallback: 'LOAD_FAILED' | 'WAIVE_FAILED' | 'COLLECT_FAILED'): string =>
      tErrors(err instanceof FinesPaymentsRequestError ? resolveFinesErrorKey(err.statusCode, err.errorCode, fallback) : fallback),
    [tErrors],
  );
  const scope = useMemo(() => ({
    libraryId: libraryId ?? currentUser?.libraryId ?? currentUser?.tenantId,
    branchId: currentUser?.branchId ?? null, userId: currentUser?.userId,
  }), [libraryId, currentUser?.libraryId, currentUser?.tenantId, currentUser?.branchId, currentUser?.userId]);

  const query = useQuery({
    queryKey: [...MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.list(scope, { status: activeTab }), page, pageSize, tableSearchQuery.trim()] as const,
    staleTime: 30_000,
    queryFn: async () => {
      const search = tableSearchQuery.trim() || undefined;
      const [res, ledgerRes] = await Promise.all([fetchManagerFinesPayments({ page, limit: pageSize, search }), fetchManagerPaymentsLedger({ page, limit: pageSize, search })]);
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED');
      if (!ledgerRes.success) toast.error(resolveError(new FinesPaymentsRequestError(ledgerRes.statusCode, ledgerRes.errorCode || 'LOAD_FAILED'), 'LOAD_FAILED'), { id: 'fines-ledger-load-error' });
      const seenReceipts = new Set(res.data.paymentHistory.map((h) => h.receipt || h.id));
      const extraReceipts: ManagerReceiptRecord[] = [];
      if (ledgerRes.success && Array.isArray(ledgerRes.data)) {
        for (const row of ledgerRes.data) {
          if (seenReceipts.has(row.receiptNumber)) continue;
          seenReceipts.add(row.receiptNumber);
          const totalMinor = Math.max(0, Number(row.amountMinor || 0) + Number(row.lateFeeMinor || 0));
          const modeRaw = (row.mode || 'CASH').toUpperCase();
          const modeLabel: PaymentHistoryRow['mode'] = modeRaw === 'UPI' ? 'UPI' : modeRaw === 'CARD' ? 'Card' : modeRaw === 'BANK' ? 'Bank Transfer' : 'Cash';
          extraReceipts.push({ id: row.id, receiptNumber: row.receiptNumber, txnId: row.txnId || row.id, member: row.memberName || 'Member', plan: row.remark?.trim() || 'Membership Fee', lateFee: Math.max(0, Number(row.lateFeeMinor || 0)), amount: totalMinor, mode: modeLabel, date: row.paymentDate, status: row.status || 'COMPLETED', phone: row.phone || '', email: row.email || '', collectedBy: row.receivedBy || 'Manager' });
        }
      }
      return {
        pendingFines: res.data.pendingFines, paymentHistory: res.data.paymentHistory, receipts: [...res.data.receipts, ...extraReceipts],
        finesTotal: typeof res.meta?.total === 'number' ? res.meta.total : res.data.pendingFines.length,
        ledgerTotal: ledgerRes.success && typeof ledgerRes.meta?.total === 'number' ? ledgerRes.meta.total : res.data.receipts.length + extraReceipts.length,
      };
    },
  });

  const kpisQuery = useQuery({
    queryKey: [...MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.list(scope, { status: 'kpis' }), timeHorizon, customStartDate, customEndDate, tableSearchQuery.trim()] as const,
    staleTime: 30_000,
    queryFn: async () => {
      const kpiRes = await fetchManagerFinesKpis({ timeHorizon, fromDate: customStartDate || undefined, toDate: customEndDate || undefined, search: tableSearchQuery.trim() || undefined });
      if (!kpiRes.success) throw new FinesPaymentsRequestError(kpiRes.statusCode, kpiRes.errorCode || 'LOAD_FAILED');
      return kpiRes.data;
    },
  });

  const livePendingFines = query.data?.pendingFines ?? EMPTY_PENDING;
  const liveHistoryRows = query.data?.paymentHistory ?? EMPTY_HISTORY;
  const receiptRows = query.data?.receipts ?? EMPTY_RECEIPTS;

  const translateFineType = useCallback((value: unknown) => {
    const raw = String(value ?? '').trim(); const upper = raw.toUpperCase();
    if (upper === 'LATE_FEE' || raw === 'Late Fee') return tManagerUi('late_fee');
    if (upper === 'LOST_KEY') return 'Lost Key'; if (upper === 'DISCIPLINE') return 'Discipline';
    if (upper === 'DAMAGE' || raw === 'Damage Charge') return tManagerUi('damage_charge');
    if (raw === 'Overdue Book') return tManagerUi('overdue_book'); if (raw === 'Lost Book Charge') return tManagerUi('lost_book_charge');
    return raw;
  }, [tManagerUi]);

  const translatePaymentMode = useCallback((value: unknown) => {
    const mode = String(value ?? '').trim().toLowerCase();
    if (mode === 'cash' || mode === 'upi' || mode === 'card') return tManagerUi(mode);
    if (mode === 'bank' || mode === 'bank transfer') return tManagerUi('bank');
    return String(value ?? '');
  }, [tManagerUi]);

  const matchesHorizon = useCallback((dateStr: string) => isDateInTimeHorizon(dateStr, timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);
  const q = tableSearchQuery.trim().toLowerCase();
  const horizonReceipts = useMemo(() => receiptRows.filter((r) => matchesHorizon(r.date)), [receiptRows, matchesHorizon]);
  const horizonPending = useMemo(() => livePendingFines.filter((f) => matchesHorizon(f.date)), [livePendingFines, matchesHorizon]);
  const horizonHistory = useMemo(() => liveHistoryRows.filter((h) => matchesHorizon(h.date)), [liveHistoryRows, matchesHorizon]);

  const filteredPendingFines = useMemo(() => horizonPending
    .filter((f) => activeTab === 'pending' ? f.status === 'Pending' : f.status === 'Partially Paid')
    .filter((f) => (fineTypeFilter === 'all' || f.type.toLowerCase() === fineTypeFilter.toLowerCase()) && (!q || f.id.toLowerCase().includes(q) || f.member.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))),
    [q, activeTab, fineTypeFilter, horizonPending]);
  const filteredHistoryRows = useMemo(() => horizonHistory.filter((h) =>
    (historyModeFilter === 'all' || h.mode.toLowerCase() === historyModeFilter.toLowerCase()) &&
    (!q || (h.receipt && h.receipt.toLowerCase().includes(q)) || h.id.toLowerCase().includes(q) || h.member.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.collectedBy.toLowerCase().includes(q))),
    [q, historyModeFilter, horizonHistory]);
  const filteredReceiptRows = useMemo(() => horizonReceipts.filter((r) =>
    (receiptModeFilter === 'all' || r.mode.toLowerCase() === receiptModeFilter.toLowerCase()) &&
    (!q || r.txnId.toLowerCase().includes(q) || r.receiptNumber.toLowerCase().includes(q) || r.member.toLowerCase().includes(q) || r.plan.toLowerCase().includes(q) || r.phone.includes(q) || r.collectedBy.toLowerCase().includes(q))),
    [q, horizonReceipts, receiptModeFilter]);

  const k = kpisQuery.data;
  const dashboardKpis = useMemo(() => buildFinesDashboardKpis({
    todaysCollection: k ? k.todaysCollectionMinor : horizonReceipts.reduce((s, r) => s + Number(r.amount ?? 0), 0),
    totalPendingFines: k ? k.totalPendingFinesMinor : horizonPending.reduce((s, f) => s + Number(f.amount ?? 0), 0),
    overdueFines: k ? k.overdueFinesMinor : horizonPending.filter((f) => /overdue|late/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    lostBookCharges: k ? k.lostKeyChargesMinor : horizonPending.filter((f) => /lost/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    damageCharges: k ? k.damageChargesMinor : horizonPending.filter((f) => /damage/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
  }, timeHorizon, formatCurrency), [k, horizonReceipts, horizonPending, timeHorizon, formatCurrency]);

  const refetchAll = useCallback(async () => { const [res] = await Promise.all([query.refetch(), kpisQuery.refetch()]); return res; }, [query, kpisQuery]);
  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);
  const mutations = useManagerFinanceFinesPaymentsMutations({ activeTab, tableSearchQuery, timeHorizonLabel, formatCurrency, resolveError });

  return {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    page, setPage, pageSize, setPageSize, finesTotal: query.data?.finesTotal ?? livePendingFines.length, ledgerTotal: query.data?.ledgerTotal ?? receiptRows.length,
    kpisCounts: k ? { pending: k.pendingCount, partiallyPaid: k.partiallyPaidCount, paid: k.paidCount, receipts: k.receiptsCount } : null,
    timeHorizonLabel, livePendingFines, liveHistoryRows, receiptRows, horizonPending, horizonHistory, horizonReceipts, filteredPendingFines, filteredHistoryRows, filteredReceiptRows, dashboardKpis,
    isLoading: query.isPending, isFetching: query.isFetching || kpisQuery.isFetching, error: query.isError ? resolveError(query.error, 'LOAD_FAILED') : null, refetch: refetchAll,
    waiveFine: mutations.waiveFine, collectFine: mutations.collectFine, isWaiving: mutations.isWaiving, isCollecting: mutations.isCollecting,
    handleExportReceiptsCsv: mutations.handleExportReceiptsCsv, handleExportPendingFinesCsv: () => void mutations.handleExportPendingFinesCsv(), handleExportHistoryCsv: mutations.handleExportHistoryCsv,
    handleShareWhatsApp: mutations.handleShareWhatsApp, handleShareEmail: mutations.handleShareEmail, handleShareSms: mutations.handleShareSms, translateFineType, translatePaymentMode,
  };
}
