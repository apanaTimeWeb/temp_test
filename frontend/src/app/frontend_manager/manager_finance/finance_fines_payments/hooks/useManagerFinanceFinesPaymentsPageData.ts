'use client';
// DATA FLOW: Tenant scope -> TanStack Query v5 fines & payments -> finance_fines_payments.api -> backend.

import { collectManagerFine, fetchManagerFinesPayments, fetchManagerPaymentsLedger, waiveManagerFine } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import { MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.query_keys';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import type { PaymentHistoryRow, PendingFineRow } from '@/app/frontend_manager/manager_finance/finance_fines_payments/types/ManagerFinanceFinesPaymentsComponentTypes';
import {
  exportPaymentHistoryCsv, exportPendingFinesCsv, exportReceiptsLedgerCsv,
  shareReceiptViaEmail, shareReceiptViaSms, shareReceiptViaWhatsApp,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import { resolveFinesErrorKey } from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsFormatting';
import { buildFinesDashboardKpis, getTimeHorizonLabel, isDateInTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics';
import { createIdempotencyKey } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

const EMPTY_PENDING: PendingFineRow[] = []; const EMPTY_HISTORY: PaymentHistoryRow[] = []; const EMPTY_RECEIPTS: ManagerReceiptRecord[] = [];

export class FinesPaymentsRequestError extends Error {
  constructor(readonly statusCode: number, readonly errorCode: string) {
    super(errorCode);
    this.name = 'FinesPaymentsRequestError';
  }
}

export interface UseManagerFinanceFinesPaymentsPageDataParams {
  formatCurrency: (n: number) => string; activeTab: string; tableSearchQuery: string; fineTypeFilter: string;
  historyModeFilter: string; receiptModeFilter: string; tManagerUi: (k: string) => string; libraryId?: string;
}

export function useManagerFinanceFinesPaymentsPageData(params: UseManagerFinanceFinesPaymentsPageDataParams) {
  const { formatCurrency, activeTab, tableSearchQuery, fineTypeFilter, historyModeFilter, receiptModeFilter, tManagerUi, libraryId } = params;
  const queryClient = useQueryClient();
  const tErrors = useTranslations('manager.manager_fines_payments.errors');
  const [timeHorizon, setTimeHorizon] = useState<ManagerFinanceTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const waiveKeyRef = useRef<{ fp: string; key: string } | null>(null);
  const collectKeyRef = useRef<{ fp: string; key: string } | null>(null);

  const resolveError = useCallback(
    (err: unknown, fallback: 'LOAD_FAILED' | 'WAIVE_FAILED' | 'COLLECT_FAILED'): string =>
      tErrors(err instanceof FinesPaymentsRequestError ? resolveFinesErrorKey(err.statusCode, err.errorCode, fallback) : fallback),
    [tErrors],
  );

  const query = useQuery({
    queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.list(libraryId, { status: activeTab }),
    staleTime: 30_000,
    queryFn: async () => {
      const [res, ledgerRes] = await Promise.all([
        fetchManagerFinesPayments(),
        fetchManagerPaymentsLedger({ limit: 100 }),
      ]);
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'LOAD_FAILED');
      const seenReceipts = new Set(res.data.paymentHistory.map((h) => h.receipt || h.id));
      const extraHistory: PaymentHistoryRow[] = [];
      const extraReceipts: ManagerReceiptRecord[] = [];
      if (ledgerRes.success && Array.isArray(ledgerRes.data)) {
        for (const row of ledgerRes.data) {
          if (seenReceipts.has(row.receiptNumber)) continue;
          seenReceipts.add(row.receiptNumber);
          const totalMinor = Math.max(0, Number(row.amountMinor || 0) + Number(row.lateFeeMinor || 0));
          const modeRaw = (row.mode || 'CASH').toUpperCase();
          const modeLabel: PaymentHistoryRow['mode'] = modeRaw === 'UPI' ? 'UPI' : modeRaw === 'CARD' ? 'Card' : modeRaw === 'BANK' ? 'Bank Transfer' : 'Cash';
          extraHistory.push({
            id: row.id,
            receipt: row.receiptNumber,
            member: row.memberName || 'Member',
            type: row.remark?.trim() || 'Membership Fee',
            amount: totalMinor,
            mode: modeLabel,
            date: row.paymentDate,
            collectedBy: row.receivedBy || 'Manager',
          });
          extraReceipts.push({
            id: row.id,
            receiptNumber: row.receiptNumber,
            txnId: row.txnId || row.id,
            member: row.memberName || 'Member',
            plan: row.remark?.trim() || 'Membership Fee',
            lateFee: Math.max(0, Number(row.lateFeeMinor || 0)),
            amount: totalMinor,
            mode: modeLabel,
            date: row.paymentDate,
            status: row.status || 'COMPLETED',
            phone: row.phone || '',
            email: '',
            collectedBy: row.receivedBy || 'Manager',
          });
        }
      }
      return {
        pendingFines: res.data.pendingFines,
        paymentHistory: [...res.data.paymentHistory, ...extraHistory],
        receipts: [...res.data.receipts, ...extraReceipts],
      };
    },
  });

  const waiveMutation = useMutation({
    mutationFn: async (vars: { id: string; reason: string; waiveAmountMinor?: number }) => {
      const fp = `${vars.id}|${vars.waiveAmountMinor ?? ''}|${vars.reason}`;
      if (waiveKeyRef.current?.fp !== fp) waiveKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await waiveManagerFine(vars.id, { reason: vars.reason, waiveAmountMinor: vars.waiveAmountMinor }, waiveKeyRef.current.key);
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'WAIVE_FAILED');
      return res.data;
    },
    onSuccess: async () => { waiveKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all }); },
    onError: (err) => toast.error(resolveError(err, 'WAIVE_FAILED'), { id: 'fines-payments-waive-error' }),
  });

  const collectMutation = useMutation({
    mutationFn: async (vars: { id: string; amountPaidMinor: number; paymentMode: string; referenceId?: string }) => {
      const fp = `${vars.id}|${vars.amountPaidMinor}|${vars.paymentMode}|${vars.referenceId ?? ''}`;
      if (collectKeyRef.current?.fp !== fp) collectKeyRef.current = { fp, key: createIdempotencyKey() };
      const res = await collectManagerFine(vars.id, { amountPaidMinor: vars.amountPaidMinor, paymentMode: vars.paymentMode, referenceId: vars.referenceId }, collectKeyRef.current.key);
      if (!res.success) throw new FinesPaymentsRequestError(res.statusCode, res.errorCode || 'COLLECT_FAILED');
      return res.data;
    },
    onSuccess: async () => { collectKeyRef.current = null; await queryClient.invalidateQueries({ queryKey: MANAGER_FINANCE_FINES_PAYMENTS_QUERY_KEYS.all }); },
    onError: (err) => toast.error(resolveError(err, 'COLLECT_FAILED'), { id: 'fines-payments-collect-error' }),
  });

  const livePendingFines = query.data?.pendingFines ?? EMPTY_PENDING;
  const liveHistoryRows = query.data?.paymentHistory ?? EMPTY_HISTORY;
  const receiptRows = query.data?.receipts ?? EMPTY_RECEIPTS;

  const translateFineType = useCallback((value: unknown) => {
    const raw = String(value ?? '').trim();
    const upper = raw.toUpperCase();
    if (upper === 'LATE_FEE' || raw === 'Late Fee') return tManagerUi('late_fee');
    if (upper === 'LOST_KEY') return 'Lost Key';
    if (upper === 'DISCIPLINE') return 'Discipline';
    if (upper === 'DAMAGE' || raw === 'Damage Charge') return tManagerUi('damage_charge');
    if (raw === 'Overdue Book') return tManagerUi('overdue_book');
    if (raw === 'Lost Book Charge') return tManagerUi('lost_book_charge');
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

  const filteredPendingFines = useMemo(() => livePendingFines
    .filter((f) => activeTab === 'pending' ? f.status === 'Pending' : f.status === 'Partially Paid')
    .filter((f) => matchesHorizon(f.date) && (fineTypeFilter === 'all' || f.type.toLowerCase() === fineTypeFilter.toLowerCase()) && (!q || f.id.toLowerCase().includes(q) || f.member.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))),
    [q, activeTab, fineTypeFilter, matchesHorizon, livePendingFines]);

  const filteredHistoryRows = useMemo(() => liveHistoryRows.filter((h) =>
    matchesHorizon(h.date) && (historyModeFilter === 'all' || h.mode.toLowerCase() === historyModeFilter.toLowerCase()) &&
    (!q || (h.receipt && h.receipt.toLowerCase().includes(q)) || h.id.toLowerCase().includes(q) || h.member.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.collectedBy.toLowerCase().includes(q))),
    [q, historyModeFilter, matchesHorizon, liveHistoryRows]);

  const filteredReceiptRows = useMemo(() => receiptRows.filter((r) =>
    matchesHorizon(r.date) && (receiptModeFilter === 'all' || r.mode.toLowerCase() === receiptModeFilter.toLowerCase()) &&
    (!q || r.txnId.toLowerCase().includes(q) || r.receiptNumber.toLowerCase().includes(q) || r.member.toLowerCase().includes(q) || r.plan.toLowerCase().includes(q) || r.phone.includes(q) || r.collectedBy.toLowerCase().includes(q))),
    [q, receiptRows, receiptModeFilter, matchesHorizon]);

  const dashboardKpis = useMemo(() => buildFinesDashboardKpis({
    todaysCollection: receiptRows.reduce((s, r) => s + Number(r.amount ?? 0), 0),
    totalPendingFines: livePendingFines.reduce((s, f) => s + Number(f.amount ?? 0), 0),
    overdueFines: livePendingFines.filter((f) => /overdue|late/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    lostBookCharges: livePendingFines.filter((f) => /lost/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    damageCharges: livePendingFines.filter((f) => /damage/i.test(String(f.type ?? ''))).reduce((s, f) => s + Number(f.amount ?? 0), 0),
  }, timeHorizon, formatCurrency), [receiptRows, livePendingFines, timeHorizon, formatCurrency]);

  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);

  return {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    timeHorizonLabel, livePendingFines, liveHistoryRows, receiptRows, filteredPendingFines, filteredHistoryRows, filteredReceiptRows, dashboardKpis,
    isLoading: query.isPending, isFetching: query.isFetching, error: query.isError ? resolveError(query.error, 'LOAD_FAILED') : null, refetch: query.refetch,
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
