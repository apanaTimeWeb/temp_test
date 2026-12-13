'use client';

import { fetchManagerFinesPayments } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import type { PaymentHistoryRow, PendingFineRow } from '@/app/frontend_manager/manager_finance/finance_fines_payments/types/ManagerFinanceFinesPaymentsComponentTypes';
import {
  exportPaymentHistoryCsv, exportPendingFinesCsv, exportReceiptsLedgerCsv,
  shareReceiptViaEmail, shareReceiptViaSms, shareReceiptViaWhatsApp,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import {
  buildFinesDashboardKpis, getTimeHorizonLabel, isDateInTimeHorizon,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

export interface UseManagerFinanceFinesPaymentsPageDataParams {
  formatCurrency: (n: number) => string;
  activeTab: string;
  tableSearchQuery: string;
  fineTypeFilter: string;
  historyModeFilter: string;
  receiptModeFilter: string;
  tManagerUi: (k: string) => string;
}

export function useManagerFinanceFinesPaymentsPageData({
  formatCurrency, activeTab, tableSearchQuery, fineTypeFilter, historyModeFilter, receiptModeFilter, tManagerUi,
}: UseManagerFinanceFinesPaymentsPageDataParams) {
  const [timeHorizon, setTimeHorizon] = useState<ManagerFinanceTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [livePendingFines, setLivePendingFines] = useState<PendingFineRow[]>([]);
  const [liveHistoryRows, setLiveHistoryRows] = useState<PaymentHistoryRow[]>([]);
  const [liveReceipts, setLiveReceipts] = useState<ManagerReceiptRecord[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerFinesPayments()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load fines & payments', { id: 'fines-payments-load-error' });
          return;
        }
        const d = res.data;
        if (Array.isArray(d.pendingFines)) setLivePendingFines(d.pendingFines as PendingFineRow[]);
        if (Array.isArray(d.paymentHistory)) setLiveHistoryRows(d.paymentHistory as PaymentHistoryRow[]);
        if (Array.isArray(d.receipts)) setLiveReceipts(d.receipts as ManagerReceiptRecord[]);
      })
      .catch((err) => {
        if (!active) return;
        setLivePendingFines([]); setLiveHistoryRows([]); setLiveReceipts([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load fines & payments', { id: 'fines-payments-load-error' });
      });
    return () => { active = false; };
  }, []);

  const translateFineType = useCallback((value: unknown) => {
    switch (String(value ?? '')) {
      case 'Overdue Book': return tManagerUi('overdue_book');
      case 'Lost Book Charge': return tManagerUi('lost_book_charge');
      case 'Damage Charge': return tManagerUi('damage_charge');
      case 'Late Fee': return tManagerUi('late_fee');
      default: return String(value ?? '');
    }
  }, [tManagerUi]);

  const translatePaymentMode = useCallback((value: unknown) => {
    const mode = String(value ?? '').trim().toLowerCase();
    if (mode === 'cash') return tManagerUi('cash');
    if (mode === 'upi') return tManagerUi('upi');
    if (mode === 'card') return tManagerUi('card');
    if (mode === 'bank' || mode === 'bank transfer') return tManagerUi('bank');
    return String(value ?? '');
  }, [tManagerUi]);

  const receiptRows = liveReceipts;

  const matchesHorizon = useCallback(
    (dateStr: string) => isDateInTimeHorizon(dateStr, timeHorizon, customStartDate, customEndDate),
    [timeHorizon, customStartDate, customEndDate],
  );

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
      todaysCollection: liveReceipts.reduce((s, r) => s + Number(r.amount ?? 0), 0),
      totalPendingFines: livePendingFines.reduce((s, f) => s + Number(f.amount ?? 0), 0),
      overdueFines: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('overdue') || String(f.type ?? '').toLowerCase().includes('late')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
      lostBookCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('lost')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
      damageCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('damage')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
    };
    return buildFinesDashboardKpis(base, timeHorizon, formatCurrency);
  }, [liveReceipts, livePendingFines, timeHorizon, formatCurrency]);

  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);

  return {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    timeHorizonLabel, livePendingFines, liveHistoryRows, receiptRows, filteredPendingFines, filteredHistoryRows, filteredReceiptRows, dashboardKpis,
    handleExportReceiptsCsv: () => exportReceiptsLedgerCsv(filteredReceiptRows, timeHorizonLabel),
    handleExportPendingFinesCsv: () => exportPendingFinesCsv(filteredPendingFines, activeTab, timeHorizonLabel),
    handleExportHistoryCsv: () => exportPaymentHistoryCsv(filteredHistoryRows, timeHorizonLabel),
    handleShareWhatsApp: (r: ManagerReceiptRecord) => shareReceiptViaWhatsApp(r, formatCurrency),
    handleShareEmail: (r: ManagerReceiptRecord) => shareReceiptViaEmail(r, formatCurrency),
    handleShareSms: shareReceiptViaSms,
    translateFineType, translatePaymentMode,
  };
}
