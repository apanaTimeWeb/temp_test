'use client';

import { fetchManagerFinesPayments } from '@/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api';
import type { ManagerReceiptRecord } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage';
import type { ManagerFinanceTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsTimeHorizonBar';
import {
  MANAGER_FINANCE_SAMPLE_FINE_DASHBOARD_AMOUNTS,
  MANAGER_FINANCE_SAMPLE_PAYMENT_HISTORY,
  MANAGER_FINANCE_SAMPLE_PENDING_FINES,
  MANAGER_FINANCE_SAMPLE_RECEIPTS,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/hooks/ManagerFinanceFinesPaymentsDemoRepository';
import {
  exportPaymentHistoryCsv, exportPendingFinesCsv, exportReceiptsLedgerCsv,
  shareReceiptViaEmail, shareReceiptViaSms, shareReceiptViaWhatsApp,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare';
import {
  buildFinesDashboardKpis, getTimeHorizonLabel, isDateInTimeHorizon,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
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
  const isDemoMode = isFrontendDemoModeEnabled();
  const [timeHorizon, setTimeHorizon] = useState<ManagerFinanceTimeHorizon>('this_month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [livePendingFines, setLivePendingFines] = useState<typeof MANAGER_FINANCE_SAMPLE_PENDING_FINES>([]);
  const [liveHistoryRows, setLiveHistoryRows] = useState<typeof MANAGER_FINANCE_SAMPLE_PAYMENT_HISTORY>([]);
  const [liveReceipts, setLiveReceipts] = useState<ManagerReceiptRecord[]>([]);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void fetchManagerFinesPayments()
      .then((res) => {
        if (!active) return;
        if (!res.success || !res.data) {
          toast.error(res.message || 'Failed to load fines & payments', { id: 'fines-payments-load-error' });
          return;
        }
        const d = res.data;
        if (Array.isArray(d.pendingFines)) setLivePendingFines(d.pendingFines as typeof MANAGER_FINANCE_SAMPLE_PENDING_FINES);
        if (Array.isArray(d.paymentHistory)) setLiveHistoryRows(d.paymentHistory as typeof MANAGER_FINANCE_SAMPLE_PAYMENT_HISTORY);
        if (Array.isArray(d.receipts)) setLiveReceipts(d.receipts as ManagerReceiptRecord[]);
      })
      .catch((err) => {
        if (!active) return;
        setLivePendingFines([]); setLiveHistoryRows([]); setLiveReceipts([]);
        toast.error(err instanceof Error ? err.message : 'Failed to load fines & payments', { id: 'fines-payments-load-error' });
      });
    return () => { active = false; };
  }, [isDemoMode]);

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

  const receiptRows = useMemo<ManagerReceiptRecord[]>(() => {
    if (!isDemoMode) return liveReceipts;
    return MANAGER_FINANCE_SAMPLE_RECEIPTS.map((r) => ({
      id: r.id, txnId: r.id, receiptNumber: r.receiptNumber, member: `${r.studentName} (${r.studentId})`, plan: r.planName,
      lateFee: Number((r as { lateFee?: number }).lateFee ?? 0), amount: Number(r.amount), mode: r.paymentMode,
      date: r.date.split('T')[0], status: (r as { status?: string }).status ?? 'Completed', phone: r.phone,
      email: `${r.studentName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      collectedBy: (r as { collectedBy?: string }).collectedBy ?? 'Branch Manager Satyam',
    }));
  }, [isDemoMode, liveReceipts]);

  const matchesHorizon = useCallback(
    (dateStr: string) => isDateInTimeHorizon(dateStr, timeHorizon, customStartDate, customEndDate),
    [timeHorizon, customStartDate, customEndDate],
  );

  const q = tableSearchQuery.trim().toLowerCase();
  const pendingSource = isDemoMode ? MANAGER_FINANCE_SAMPLE_PENDING_FINES : livePendingFines;
  const filteredPendingFines = useMemo(() => pendingSource
    .filter((f) => activeTab === 'pending' ? f.status === 'Pending' : f.status === 'Partially Paid')
    .filter((f) => matchesHorizon(f.date) && (fineTypeFilter === 'all' || f.type.toLowerCase() === fineTypeFilter.toLowerCase()) && (!q || f.id.toLowerCase().includes(q) || f.member.toLowerCase().includes(q) || f.type.toLowerCase().includes(q))),
    [q, activeTab, fineTypeFilter, matchesHorizon, pendingSource]);

  const historySource = isDemoMode ? MANAGER_FINANCE_SAMPLE_PAYMENT_HISTORY : liveHistoryRows;
  const filteredHistoryRows = useMemo(() => historySource.filter((h) =>
    matchesHorizon(h.date) && (historyModeFilter === 'all' || h.mode.toLowerCase() === historyModeFilter.toLowerCase()) &&
    (!q || (h.receipt && h.receipt.toLowerCase().includes(q)) || h.id.toLowerCase().includes(q) || h.member.toLowerCase().includes(q) || h.type.toLowerCase().includes(q) || h.collectedBy.toLowerCase().includes(q))
  ), [q, historyModeFilter, matchesHorizon, historySource]);

  const filteredReceiptRows = useMemo(() => receiptRows.filter((r) =>
    matchesHorizon(r.date) && (receiptModeFilter === 'all' || r.mode.toLowerCase() === receiptModeFilter.toLowerCase()) &&
    (!q || r.txnId.toLowerCase().includes(q) || r.receiptNumber.toLowerCase().includes(q) || r.member.toLowerCase().includes(q) || r.plan.toLowerCase().includes(q) || r.phone.includes(q) || r.collectedBy.toLowerCase().includes(q))
  ), [q, receiptRows, receiptModeFilter, matchesHorizon]);

  const dashboardKpis = useMemo(() => {
    const base = isDemoMode
      ? MANAGER_FINANCE_SAMPLE_FINE_DASHBOARD_AMOUNTS
      : {
          todaysCollection: liveReceipts.reduce((s, r) => s + Number(r.amount ?? 0), 0),
          totalPendingFines: livePendingFines.reduce((s, f) => s + Number(f.amount ?? 0), 0),
          overdueFines: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('overdue') || String(f.type ?? '').toLowerCase().includes('late')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
          lostBookCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('lost')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
          damageCharges: livePendingFines.filter((f) => String(f.type ?? '').toLowerCase().includes('damage')).reduce((s, f) => s + Number(f.amount ?? 0), 0),
        };
    return buildFinesDashboardKpis(base, timeHorizon, isDemoMode, formatCurrency);
  }, [isDemoMode, liveReceipts, livePendingFines, timeHorizon, formatCurrency]);

  const timeHorizonLabel = useMemo(() => getTimeHorizonLabel(timeHorizon, customStartDate, customEndDate), [timeHorizon, customStartDate, customEndDate]);

  return {
    timeHorizon, setTimeHorizon, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate,
    timeHorizonLabel, receiptRows, filteredPendingFines, filteredHistoryRows, filteredReceiptRows, dashboardKpis,
    handleExportReceiptsCsv: () => exportReceiptsLedgerCsv(filteredReceiptRows, timeHorizonLabel),
    handleExportPendingFinesCsv: () => exportPendingFinesCsv(filteredPendingFines, activeTab, timeHorizonLabel),
    handleExportHistoryCsv: () => exportPaymentHistoryCsv(filteredHistoryRows, timeHorizonLabel),
    handleShareWhatsApp: (r: ManagerReceiptRecord) => shareReceiptViaWhatsApp(r, formatCurrency),
    handleShareEmail: (r: ManagerReceiptRecord) => shareReceiptViaEmail(r, formatCurrency),
    handleShareSms: shareReceiptViaSms,
    translateFineType, translatePaymentMode,
  };
}
