'use client';

// DATA FLOW: Tenant scope -> TanStack Query v5 fines & payments -> finance_fines_payments.api -> backend.

import { collectManagerFine, fetchManagerFinesPayments, waiveManagerFine } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.query_keys';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import {
  exportPaymentHistoryCsv, exportPendingFinesCsv, exportReceiptsLedgerCsv,
  shareReceiptViaEmail, shareReceiptViaSms, shareReceiptViaWhatsApp,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import {
  buildFinesDashboardKpis, getTimeHorizonLabel, isDateInTimeHorizon,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics';
import { createIdempotencyKey } from '@/lib/api';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

export interface UseManagerFinanceFinesPaymentsPageDataParams {
  formatCurrency: (n: number) => string; activeTab: string; tableSearchQuery: string; fineTypeFilter: string;
  historyModeFilter: string; receiptModeFilter: string; tManagerUi: (k: string) => string; libraryId?: string;
}

export function useManagerFinanceFinesPaymentsPageData({
  formatCurrency, activeTab, tableSearchQuery, fineTypeFilter, historyModeFilter, receiptModeFilter, tManagerUi, libraryId,
}: UseManagerFinanceFinesPaymentsPageDataParams) {
  const queryClient = useQueryClient();
  const [timeHorizon, setTimeHorizon] = useState<ManagerFinanceTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const waiveKeyRef = useRef<{ id: string; key: string } | null>(null);
  const collectKeyRef = useRef<{ id: string; key: string } | null>(null);

  const listKey = MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.list(libraryId, { status: activeTab });

  const query = useQuery({
    queryKey: listKey,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await fetchManagerFinesPayments();
      if (!res.success) {
        const msg = res.message || 'Failed to load fines & payments';
        toast.error(msg, { id: 'fines-payments-load-error' });
        throw new Error(msg);
      }
      return res.data;
    },
  });

  const waiveMutation = useMutation({
    mutationFn: async (vars: { id: string; reason: string; waiveAmountMinor?: number }) => {
      if (!waiveKeyRef.current || waiveKeyRef.current.id !== vars.id) {
        waiveKeyRef.current = { id: vars.id, key: createIdempotencyKey() };
      }
      const res = await waiveManagerFine(vars.id, { reason: vars.reason, waiveAmountMinor: vars.waiveAmountMinor }, waiveKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to waive fine');
      return res.data;
    },
    onSuccess: async () => {
      waiveKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to waive fine', {
        id: 'fines-payments-waive-error',
      });
    },
  });

  const collectMutation = useMutation({
    mutationFn: async (vars: { id: string; amountPaidMinor: number; paymentMode: string; referenceId?: string }) => {
      if (!collectKeyRef.current || collectKeyRef.current.id !== vars.id) {
        collectKeyRef.current = { id: vars.id, key: createIdempotencyKey() };
      }
      const res = await collectManagerFine(vars.id, { amountPaidMinor: vars.amountPaidMinor, paymentMode: vars.paymentMode, referenceId: vars.referenceId }, collectKeyRef.current.key);
      if (!res.success) throw new Error(res.message || 'Failed to collect fine');
      return res.data;
    },
    onSuccess: async () => {
      collectKeyRef.current = null;
      await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Failed to collect fine', {
        id: 'fines-payments-collect-error',
      });
    },
  });

  const livePendingFines = query.data?.pendingFines ?? [];
  const liveHistoryRows = query.data?.paymentHistory ?? [];
  const receiptRows = query.data?.receipts ?? [];

  const translateFineType = useCallback((value: unknown) => {
    const k = String(value ?? '');
    if (k === 'Overdue Book') return tManagerUi('overdue_book');
    if (k === 'Lost Book Charge') return tManagerUi('lost_book_charge');
    if (k === 'Damage Charge') return tManagerUi('damage_charge');
    if (k === 'Late Fee') return tManagerUi('late_fee');
    return k;
  }, [tManagerUi]);

  const translatePaymentMode = useCallback((value: unknown) => {
    const mode = String(value ?? '').trim().toLowerCase();
    if (mode === 'cash' || mode === 'upi' || mode === 'card') return tManagerUi(mode);
    if (mode === 'bank' || mode === 'bank transfer') return tManagerUi('bank');
    return String(value ?? '');
  }, [tManagerUi]);

  const matchesHorizon = useCallback((dateStr: string) => isDateInTimeHorizon(dateStr, timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);

  const q = tableSearchQuery.trim().toLowerCase();
  const filteredPendingFines = useMemo(() => livePendingFines
    .filter((f) => activeTab === 'pending' ? f.status === 'Pending' : f.status === 'Partially Paid')
    .filter((f) => matchesHorizon(f.date) && (fineTypeFilter === 'all' || f.type.toLowerCase() === fineTypeFilter.toLowerCase()) && (!q || f.id.toLowerCase().includes(q) || f.member.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))),
    [q, activeTab, fineTypeFilter, matchesHorizon, livePendingFines]);

  const filteredHistoryRows = useMemo(() => liveHistoryRows.filter((h) =>
    matchesHorizon(h.date) && (historyModeFilter === 'all' || h.mode.toLowerCase() === historyModeFilter.toLowerCase()) &&
    (!q || (h.receipt && h.receipt.toLowerCase().includes(q)) || h.id.toLowerCase().includes(q) || h.member.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.collectedBy.toLowerCase().includes(q))
  ), [q, historyModeFilter, matchesHorizon, liveHistoryRows]);

  const filteredReceiptRows = useMemo(() => receiptRows.filter((r) =>
    matchesHorizon(r.date) && (receiptModeFilter === 'all' || r.mode.toLowerCase() === receiptModeFilter.toLowerCase()) &&
    (!q || r.txnId.toLowerCase().includes(q) || r.receiptNumber.toLowerCase().includes(q) || r.member.toLowerCase().includes(q) || r.plan.toLowerCase().includes(q) || r.phone.includes(q) || r.collectedBy.toLowerCase().includes(q))
  ), [q, receiptRows, receiptModeFilter, matchesHorizon]);

  const dashboardKpis = useMemo(() => {
    const base = {
      todaysCollection: receiptRows.reduce((s, r) => s + Number(r.amount ?? 0), 0),
      totalPendingFines: livePendingFines.reduce((s, f) => s + Number(f.amount ?? 0), 0),
      overdueFines: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('overdue') || String(f.type ?? '').toLowerCase().includes('late')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
      lostBookCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('lost')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
      damageCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('damage')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    };
    return buildFinesDashboardKpis(base, timeHorizon, formatCurrency);
  }, [receiptRows, livePendingFines, timeHorizon, formatCurrency]);

  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);

  return {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    timeHorizonLabel, livePendingFines, liveHistoryRows, receiptRows, filteredPendingFines, filteredHistoryRows, filteredReceiptRows, dashboardKpis,
    isLoading: query.isLoading, isFetching: query.isFetching, error: query.error instanceof Error ? query.error.message : null, refetch: query.refetch,
    waiveFine: waiveMutation.mutateAsync, collectFine: collectMutation.mutateAsync,
    isWaiving: waiveMutation.isPending, isCollecting: collectMutation.isPending,
    handleExportReceiptsCsv: () => exportReceiptsLedgerCsv(filteredReceiptRows, timeHorizonLabel),
    handleExportPendingFinesCsv: () => exportPendingFinesCsv(filteredPendingFines, activeTab, timeHorizonLabel),
    handleExportHistoryCsv: () => exportPaymentHistoryCsv(filteredHistoryRows, timeHorizonLabel),
    handleShareWhatsApp: (r: ManagerReceiptRecord) => shareReceiptViaWhatsApp(r, formatCurrency),
    handleShareEmail: (r: ManagerReceiptRecord) => shareReceiptViaEmail(r, formatCurrency),
    handleShareSms: shareReceiptViaSms,
    translateFineType, translatePaymentMode,
  };
}
