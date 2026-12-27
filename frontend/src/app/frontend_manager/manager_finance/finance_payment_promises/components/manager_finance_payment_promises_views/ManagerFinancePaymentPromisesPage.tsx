'use client';

import { ManagerFinancePaymentPromisesLoadingState } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/ManagerFinancePaymentPromisesLoadingState';
import { ManagerFinancePaymentPromisesAddModal } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesAddModal';
import ManagerFinancePaymentPromisesDueBanner from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesDueBanner';
import ManagerFinancePaymentPromisesEditModal from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesEditModal';
import { ManagerFinancePaymentPromisesKpis } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesKpis';
import { ManagerFinancePaymentPromisesMarkPaidModal } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesMarkPaidModal';
import ManagerFinancePaymentPromisesTable, { type PromiseSortField } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesTable';
import ManagerFinancePaymentPromisesTimeHorizonBar, { type ManagerPromisesTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesTimeHorizonBar';
import { MANAGER_FINANCE_PAYMENT_PROMISES_ROUTES } from '@/app/frontend_manager/manager_finance/finance_payment_promises/config/manager_finance_payment_promises.url_config';
import { useManagerPaymentPromisesFormatting } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/ManagerFinancePaymentPromisesFormattingHook';
import { useManagerFinancePaymentPromisesConfirm } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/useManagerFinancePaymentPromisesConfirm';
import { useManagerFinancePaymentPromisesData } from '@/app/frontend_manager/manager_finance/finance_payment_promises/hooks/useManagerFinancePaymentPromisesData';
import type { ManagerFinancePaymentPromisesRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesComponentTypes';
import type { ManagerFinancePaymentPromisesPaymentPromiseSample } from '@/app/frontend_manager/manager_finance/finance_payment_promises/types/ManagerFinancePaymentPromisesTypes';
import { formatPaymentPromisesLocalIsoDate } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesFormatting';
import { dispatchBulkPromiseWhatsApp, formatPromiseMinorDecimal, openPromiseWhatsAppReminder } from '@/app/frontend_manager/manager_finance/finance_payment_promises/utils/ManagerFinancePaymentPromisesHelpers';
import { Download, Plus, Printer, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

const PAGE_SIZE = 10;

export default function ManagerFinancePaymentPromisesPage(_routeQuery: ManagerFinancePaymentPromisesRouteQueryProps) {
  const router = useRouter();
  const tManagerUi = useTranslations('manager.manager_payment_promises.ui');
  const { formatCurrency, formatDate } = useManagerPaymentPromisesFormatting();
  const { confirm, dialog: confirmDialog } = useManagerFinancePaymentPromisesConfirm();
  const searchInputId = useId();
  const statusSelectId = useId();
  const todayDateStr = useMemo(() => formatPaymentPromisesLocalIsoDate(), []);
  const { promisesList, memberCandidates, markPromisePaid, exportPromisesCsv, createPromise, updatePromise, isLoading, isCreating, isMarkingPaid, error, refetch } = useManagerFinancePaymentPromisesData(todayDateStr);

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState(() => _routeQuery.name || _routeQuery.smartId || _routeQuery.phone || '');
  const [timeHorizon, setTimeHorizon] = useState<ManagerPromisesTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [page, setPage] = useState(0);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [markPaidTarget, setMarkPaidTarget] = useState<ManagerFinancePaymentPromisesPaymentPromiseSample | null>(null);
  const [selectedPromise, setSelectedPromise] = useState<ManagerFinancePaymentPromisesPaymentPromiseSample | null>(null);
  const [editModalMode, setEditModalMode] = useState<'edit' | 'details'>('edit');
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [sortField, setSortField] = useState<PromiseSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const noticeTimerRef = useRef<number | null>(null);

  useEffect(() => () => { if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current); }, []);

  const showNotice = (msg: string) => {
    setFeedbackToast(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => { setFeedbackToast(null); noticeTimerRef.current = null; }, 4000);
  };

  const dueTodayPromises = useMemo(
    () => promisesList.filter((p) => p.status !== 'fulfilled' && p.status !== 'broken' && (p.expectedDate === todayDateStr || p.daysUntilDue <= 0)),
    [promisesList, todayDateStr],
  );
  const dueTodayTotal = useMemo(() => dueTodayPromises.reduce((sum, p) => sum + p.promisedAmount, 0), [dueTodayPromises]);

  const timeHorizonLabel = useMemo(() => {
    const map: Record<ManagerPromisesTimeHorizon, string> = { today: 'Today', this_week: 'This Week', this_month: 'This Month', custom: 'Custom Range', all: 'All Time' };
    return map[timeHorizon] || 'All Time';
  }, [timeHorizon]);

  const horizonFiltered = useMemo(() => promisesList.filter((p) => {
    if (timeHorizon === 'all') return true;
    if (timeHorizon === 'today') return p.expectedDate === todayDateStr || (p.daysUntilDue === 0 && p.status !== 'fulfilled');
    if (timeHorizon === 'this_week') return (p.daysUntilDue >= 0 && p.daysUntilDue <= 7) || (p.status === 'overdue' && p.daysUntilDue >= -7);
    if (timeHorizon === 'this_month') return (p.daysUntilDue >= 0 && p.daysUntilDue <= 30) || (p.status === 'overdue' && p.daysUntilDue >= -30);
    if (timeHorizon === 'custom') {
      if (customStartDate && customEndDate && customStartDate > customEndDate) return false;
      if (customStartDate && p.expectedDate < customStartDate) return false;
      if (customEndDate && p.expectedDate > customEndDate) return false;
    }
    return true;
  }), [promisesList, timeHorizon, customStartDate, customEndDate, todayDateStr]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return horizonFiltered.filter((p) => (statusFilter === 'all' || p.status === statusFilter) && (!q || p.studentName.toLowerCase().includes(q) || p.smartId.toLowerCase().includes(q)));
  }, [horizonFiltered, statusFilter, searchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number'
        ? aVal - bVal
        : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / PAGE_SIZE));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * PAGE_SIZE, (effectivePage + 1) * PAGE_SIZE);

  const handleMarkPaid = (promise: ManagerFinancePaymentPromisesPaymentPromiseSample) => {
    setMarkPaidTarget(promise);
  };

  const handleConfirmMarkPaid = async (payload: { promise: ManagerFinancePaymentPromisesPaymentPromiseSample; mode: 'CASH' | 'UPI' | 'CARD' | 'BANK'; txnId?: string }) => {
    const formattedAmt = formatCurrency(payload.promise.promisedAmount);
    const result = await markPromisePaid(payload.promise, payload.mode, payload.txnId);
    showNotice(result.ok ? `Promise marked as PAID (${payload.mode}) for ${payload.promise.studentName} (${formattedAmt})!` : (result.error || tManagerUi('mark_paid_failed_notice')));
    if (result.ok) setMarkPaidTarget(null);
  };

  const openModalWith = (promise: ManagerFinancePaymentPromisesPaymentPromiseSample, mode: 'edit' | 'details') => {
    setSelectedPromise(promise);
    setEditModalMode(mode);
    setEditAmount(formatPromiseMinorDecimal(promise.promisedAmount));
    setEditDate(promise.expectedDate);
    setEditRemarks(promise.remarks || '');
  };

  const handleSavePromise = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPromise) return;
    const rawEdit = editAmount.trim();
    let updatedAmount = selectedPromise.promisedAmount;
    if (/^\d+(?:\.\d{1,2})?$/.test(rawEdit)) {
      const [whole, frac = ''] = rawEdit.split('.');
      const minorBig = BigInt(whole) * 100n + BigInt(frac.padEnd(2, '0'));
      if (minorBig > 0n && minorBig <= BigInt(Number.MAX_SAFE_INTEGER)) updatedAmount = Number(minorBig);
    }
    try {
      await updatePromise({
        id: selectedPromise.backendId ?? String(selectedPromise.id),
        body: { promisedAmountMinor: updatedAmount, expectedDate: editDate || selectedPromise.expectedDate, notes: editRemarks.trim() },
      });
      showNotice(`Payment promise updated successfully for ${selectedPromise.studentName}!`);
      setSelectedPromise(null);
    } catch {
      // Localized toast handled in hook
    }
  };

  const handleCollectThisAmount = (promise: ManagerFinancePaymentPromisesPaymentPromiseSample) => {
    const phoneParam = promise.phone ? `&phone=${encodeURIComponent(promise.phone)}` : '';
    const memberParam = encodeURIComponent(promise.memberId ?? String(promise.id));
    router.push(`${MANAGER_FINANCE_PAYMENT_PROMISES_ROUTES.COLLECT_FEE_TARGET}?id=${memberParam}&name=${encodeURIComponent(promise.studentName)}&smartId=${encodeURIComponent(promise.smartId)}&amount=${formatPromiseMinorDecimal(promise.promisedAmount)}&promiseId=${encodeURIComponent(promise.backendId ?? String(promise.id))}${phoneParam}`);
  };

  const handleWhatsAppPromise = (p: ManagerFinancePaymentPromisesPaymentPromiseSample) => {
    const result = openPromiseWhatsAppReminder(p);
    if (result.ok) {
      showNotice(tManagerUi('whatsapp_opened_for_student', { name: p.studentName }));
      return;
    }
    if (result.reason === 'missing_phone' || result.reason === 'invalid_phone') {
      showNotice(tManagerUi('whatsapp_invalid_phone', { name: p.studentName }));
      return;
    }
    showNotice(tManagerUi('whatsapp_popup_blocked'));
  };

  const handleBulkWhatsApp = () => {
    const result = dispatchBulkPromiseWhatsApp(dueTodayPromises);
    if (!result.opened) {
      showNotice(result.reason === 'popup_blocked' ? tManagerUi('whatsapp_popup_blocked') : tManagerUi('whatsapp_no_valid_due_phones'));
      return;
    }
    showNotice(tManagerUi('whatsapp_due_opened_single', { name: result.firstStudent ?? '', validCount: result.validCount, skippedCount: result.skippedCount }));
  };

  if (isLoading && promisesList.length === 0) return <ManagerFinancePaymentPromisesLoadingState />;

  return (
    <div className="space-y-6" data-testid="manager-finance-payment-promises-page" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <span>{error}</span>
          <button type="button" onClick={() => void refetch()} className="min-h-11 px-3 py-1 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer">
            {tManagerUi('retry_label')}
          </button>
        </div>
      )}

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="fin-page-title">{tManagerUi('payment_promises')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-success-bg text-success-text border border-success">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse" />
              {tManagerUi('active_promises_desk')}
            </span>
          </div>
          <p className="fin-page-subtitle">{tManagerUi('track_and_manage_student_payment_commitments')}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" disabled={filtered.length === 0} onClick={() => void exportPromisesCsv({ status: statusFilter !== 'all' ? statusFilter.toUpperCase() : undefined, search: searchQuery.trim() || undefined }).then((r) => { if (r.ok) showNotice(tManagerUi('exported_promises_csv', { count: r.count ?? filtered.length })); })} className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none">
            <Download size={13} className="text-text-secondary" />
            <span>{tManagerUi('export_csv_label')}</span>
          </button>
          <button type="button" onClick={() => { if (typeof window !== 'undefined') window.print(); showNotice(tManagerUi('print_promises_notice')); }} className="min-h-11 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover text-text-primary border border-border shadow-sm cursor-pointer motion-safe:transition-all focus-visible:ring-2 focus-visible:ring-focus-ring outline-none">
            <Printer size={13} className="text-text-secondary" />
            <span>{tManagerUi('print_pdf_label')}</span>
          </button>
          <button type="button" onClick={() => setIsAddModalOpen(true)} className="mgr-btn-primary text-xs shadow-sm focus-visible:ring-2 focus-visible:ring-focus-ring outline-none">
            <Plus size={14} /> {tManagerUi('record_payment_promise')}
          </button>
        </div>
      </div>

      <ManagerFinancePaymentPromisesDueBanner dueCount={dueTodayPromises.length} formattedTotal={formatCurrency(dueTodayTotal)} onBulkWhatsApp={handleBulkWhatsApp} onFilterToday={() => setTimeHorizon('today')} />

      {feedbackToast ? (
        <div className="p-3 rounded-xl bg-success-bg border border-border text-success-text text-xs font-semibold flex items-center gap-2" role="status" aria-live="polite">
          <span>{feedbackToast}</span>
        </div>
      ) : (
        <div className="sr-only" role="status" aria-live="polite">{tManagerUi('promises_loaded_status', { count: filtered.length })}</div>
      )}

      <ManagerFinancePaymentPromisesTimeHorizonBar timeHorizon={timeHorizon} onChangeTimeHorizon={setTimeHorizon} customStartDate={customStartDate} onCustomStartDateChange={setCustomStartDate} customEndDate={customEndDate} onCustomEndDateChange={setCustomEndDate} activeCount={filtered.length} />
      <ManagerFinancePaymentPromisesKpis promises={horizonFiltered} timeHorizonLabel={timeHorizonLabel} formatCurrency={formatCurrency} />

      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-surface border border-border">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100} id={searchInputId} name="searchQuery" type="text" placeholder={tManagerUi('search_by_name_or_smart_id')} className="mgr-input !pl-10 !pr-11 text-xs w-full focus-visible:ring-2 focus-visible:ring-focus-ring outline-none" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} />
          {searchQuery && (
            <button type="button" onClick={() => { setSearchQuery(''); setPage(0); }} className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={tManagerUi('clear_search_label')}>
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <select id={statusSelectId} name="statusFilter" className="min-h-11 rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto min-w-[140px] outline-none" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }} aria-label={tManagerUi('all_status')}>
          <option value="all">{tManagerUi('all_status')}</option>
          <option value="pending">{tManagerUi('pending_96f608')}</option>
          <option value="fulfilled">{tManagerUi('fulfilled')}</option>
          <option value="overdue">{tManagerUi('overdue')}</option>
          <option value="broken">Broken</option>
        </select>
        {(statusFilter !== 'all' || searchQuery.trim() !== '') && (
          <button type="button" onClick={() => { setSearchQuery(''); setStatusFilter('all'); setPage(0); }} className="min-h-11 w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
            <X size={13} /> {tManagerUi('reset_filters_label')}
          </button>
        )}
      </div>

      <ManagerFinancePaymentPromisesTable
        filtered={filtered} paginated={paginated} formatCurrency={formatCurrency} formatDate={formatDate}
        sortField={sortField} sortDirection={sortDirection} onToggleSort={(f) => { setPage(0); setSortField(f); setSortDirection((prev) => (sortField === f ? (prev === 'asc' ? 'desc' : 'asc') : 'asc')); }}
        onMarkPaid={handleMarkPaid} onCollectAmount={handleCollectThisAmount}
        onWhatsAppPromise={handleWhatsAppPromise}
        onCallPromise={(p) => {
          const digits = (p.phone || '').replace(/\D/g, '');
          if (!digits) { showNotice(tManagerUi('no_phone_recorded', { name: p.studentName })); return; }
          window.location.href = `tel:${digits}`;
        }}
        onOpenEdit={(p) => openModalWith(p, 'edit')} onOpenView={(p) => openModalWith(p, 'details')}
        startItem={totalRows === 0 ? 0 : effectivePage * PAGE_SIZE + 1} endItem={Math.min((effectivePage + 1) * PAGE_SIZE, totalRows)} totalRows={totalRows}
        effectivePage={effectivePage} pageCount={pageCount} onPrevPage={() => setPage(effectivePage - 1)} onNextPage={() => setPage(effectivePage + 1)}
        labels={{ student: tManagerUi('student'), promisedInr: tManagerUi('promised_inr'), expectedDate: tManagerUi('expected_date'), daysUntilSinceDue: tManagerUi('days_until_since_due'), timesChanged: tManagerUi('times_changed'), status: tManagerUi('status'), actions: tManagerUi('actions'), noPromises: tManagerUi('no_payment_promises_recorded'), paidOn: tManagerUi('paid_on'), daysOverdueCount: (count) => tManagerUi('days_overdue_count', { count }), daysCount: (count) => tManagerUi('days_count', { count }), translateStatus: (s) => tManagerUi(s) }}
      />

      <ManagerFinancePaymentPromisesEditModal promise={selectedPromise} mode={editModalMode} formatCurrency={formatCurrency} onClose={() => setSelectedPromise(null)} editAmount={editAmount} onEditAmountChange={setEditAmount} editDate={editDate} onEditDateChange={setEditDate} editRemarks={editRemarks} onEditRemarksChange={setEditRemarks} onSavePromise={handleSavePromise} onSwitchToEdit={() => setEditModalMode('edit')} />
      <ManagerFinancePaymentPromisesAddModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        isSubmitting={isCreating}
        studentCandidates={memberCandidates}
        onCreatePromise={async (body) => {
          const created = await createPromise(body);
          showNotice(`Payment commitment recorded for ${created.studentName} (${formatCurrency(created.promisedAmount)}) due on ${formatDate(created.expectedDate)}!`);
        }}
      />
      <ManagerFinancePaymentPromisesMarkPaidModal promise={markPaidTarget} isSubmitting={isMarkingPaid} formatCurrency={formatCurrency} onClose={() => setMarkPaidTarget(null)} onConfirm={handleConfirmMarkPaid} />
      {confirmDialog}
    </div>
  );
}
