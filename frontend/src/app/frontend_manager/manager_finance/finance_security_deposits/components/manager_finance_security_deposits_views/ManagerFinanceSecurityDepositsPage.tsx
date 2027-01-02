'use client';

import { ManagerFinanceSecurityDepositsLoadingState } from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/ManagerFinanceSecurityDepositsLoadingState';
import ManagerFinanceSecurityDepositsCollectModal from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsCollectModal';
import ManagerFinanceSecurityDepositsDeductionModal from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsDeductionModal';
import ManagerFinanceSecurityDepositsHeader from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsHeader';
import { ManagerFinanceSecurityDepositsKpis } from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsKpis';
import ManagerFinanceSecurityDepositsRefundModal, {
  type RefundDamageDeductionPayload,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsRefundModal';
import ManagerFinanceSecurityDepositsTable from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsTable';
import ManagerFinanceSecurityDepositsTimeHorizonBar, {
  type ManagerDepositsTimeHorizon,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsTimeHorizonBar';
import { useManagerSecurityDepositsFormatting } from '@/app/frontend_manager/manager_finance/finance_security_deposits/hooks/ManagerFinanceSecurityDepositsFormattingHook';
import { useManagerFinanceSecurityDepositsData } from '@/app/frontend_manager/manager_finance/finance_security_deposits/hooks/useManagerFinanceSecurityDepositsData';
import { useManagerSecurityDepositsUrlFilters } from '@/app/frontend_manager/manager_finance/finance_security_deposits/hooks/useManagerFinanceSecurityDepositsUrlFilters';
import type {
  ManagerFinanceSecurityDepositsRouteQueryProps,
  ManagerFinanceSecurityDepositsSampleDeposit,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/types/ManagerFinanceSecurityDepositsComponentTypes';
import { formatDepositsIstIsoDate } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsFormatting';
import { formatDepositInr } from '@/app/frontend_manager/manager_finance/finance_security_deposits/utils/ManagerFinanceSecurityDepositsHelpers';
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

const URL_FILTERS = { status: { defaultValue: 'all', allowedValues: ['all', 'held', 'refunded', 'forfeited'] } as const };
type DepositSortField = 'studentName' | 'depositAmount' | 'status' | 'collectedBy' | 'collectedDate' | 'deductionAmount' | 'refundedDate';

export default function ManagerFinanceSecurityDepositsPage(_routeQuery: ManagerFinanceSecurityDepositsRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_security_deposits.ui');
  const searchInputId = useId();
  const statusSelectId = useId();
  const { formatCurrency } = useManagerSecurityDepositsFormatting();
  const { values: urlFilters, setValue: setUrlFilter } = useManagerSecurityDepositsUrlFilters(URL_FILTERS);
  const statusFilter = urlFilters.status;
  const { depositsList, collectDeposit, refundDeposit, deductDeposit, exportDepositsCsv, isCollecting, isLoading, error, refetch } = useManagerFinanceSecurityDepositsData();
  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const todayIso = useMemo(() => formatDepositsIstIsoDate(new Date()), []);
  const [searchQuery, setSearchQuery] = useState('');
  const [timeHorizon, setTimeHorizon] = useState<ManagerDepositsTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 10;
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sortField, setSortField] = useState<DepositSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [refundTarget, setRefundTarget] = useState<ManagerFinanceSecurityDepositsSampleDeposit | null>(null);
  const [refundMode, setRefundMode] = useState<'cash' | 'upi' | 'bank'>('upi');
  const [refundRef, setRefundRef] = useState('');
  const [deductionTarget, setDeductionTarget] = useState<ManagerFinanceSecurityDepositsSampleDeposit | null>(null);
  const [deductionAmount, setDeductionAmount] = useState('');
  const [deductionReason, setDeductionReason] = useState('Locker Key Lost');
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => { setToastMessage(null); toastTimerRef.current = null; }, 4000);
  };

  const toggleSort = (field: DepositSortField) => {
    if (sortField === field) {
      if (sortDirection === 'asc') setSortDirection('desc');
      else { setSortField(null); setSortDirection('asc'); }
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const isInvalidCustomRange =
    timeHorizon === 'custom' && Boolean(customStartDate && customEndDate && customStartDate > customEndDate);

  const timeFilteredDeposits = useMemo(() => {
    if (timeHorizon === 'all' || isInvalidCustomRange) return depositsList;
    const [istY, istM] = todayIso.split('-').map(Number);
    const todayMs = new Date(`${todayIso}T23:59:59+05:30`).getTime();
    return depositsList.filter((d) => {
      const recDate = new Date(d.collectedDate);
      if (isNaN(recDate.getTime())) return true;
      const dateStr = formatDepositsIstIsoDate(recDate);
      if (timeHorizon === 'today') return dateStr === todayIso;
      if (timeHorizon === 'this_week') { const diff = (todayMs - recDate.getTime()) / (1000 * 3600 * 24); return diff >= 0 && diff <= 7; }
      if (timeHorizon === 'this_month') { const [dy, dm] = dateStr.split('-').map(Number); return dy === istY && dm === istM; }
      if (timeHorizon === 'custom') {
        if (customStartDate && dateStr < customStartDate) return false;
        if (customEndDate && dateStr > customEndDate) return false;
      }
      return true;
    });
  }, [depositsList, timeHorizon, customStartDate, customEndDate, isInvalidCustomRange, todayIso]);

  const timeHorizonLabel = useMemo(() => {
    if (timeHorizon === 'today') return 'Today';
    if (timeHorizon === 'this_week') return 'This Week';
    if (timeHorizon === 'this_month') return 'This Month';
    if (timeHorizon === 'custom') return customStartDate && customEndDate ? `${customStartDate} - ${customEndDate}` : 'Custom Range';
    return 'All Time';
  }, [timeHorizon, customStartDate, customEndDate]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return timeFilteredDeposits.filter((d) => (statusFilter === 'all' || d.status === statusFilter) && (!q || d.studentName.toLowerCase().includes(q) || d.smartId.toLowerCase().includes(q)));
  }, [timeFilteredDeposits, statusFilter, searchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number' ? aVal - bVal : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  const renderSortableHeader = (field: DepositSortField, label: string, align: 'left' | 'right' = 'left') => {
    const isActive = sortField === field;
    return (
      <th scope="col" aria-sort={isActive ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined} className={`py-3 px-4 ${align === 'right' ? 'text-right' : 'text-left'}`}>
        <button
          type="button"
          onClick={() => toggleSort(field)}
          className={`group inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded px-1 -mx-1 ${align === 'right' ? 'ml-auto' : ''}`}
          aria-label={`${label}, sort ${isActive ? (sortDirection === 'asc' ? 'descending' : 'ascending') : 'ascending'}`}
        >
          <span>{label}</span>
          {isActive ? (
            sortDirection === 'asc' ? <ArrowUp size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" /> : <ArrowDown size={14} className="text-text-primary font-bold shrink-0" aria-hidden="true" />
          ) : (
            <ArrowUpDown size={14} className="text-text-secondary opacity-40 group-hover:opacity-100 motion-safe:transition-opacity shrink-0" aria-hidden="true" />
          )}
        </button>
      </th>
    );
  };

  const confirmRefund = async (e: React.FormEvent, damageDeduction?: RefundDamageDeductionPayload) => {
    e.preventDefault();
    if (!refundTarget) return;
    const target = refundTarget;
    const remaining = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    if (damageDeduction && (damageDeduction.amountMajor <= 0 || damageDeduction.amountMajor > remaining)) {
      showToast(tManagerUi('deduction_failed_notice'));
      return;
    }
    const result = await refundDeposit(target, refundMode.toUpperCase(), {
      referenceId: refundRef.trim() || undefined,
      deductionAmountMajor: damageDeduction?.amountMajor,
      deductionReason: damageDeduction?.reason,
    });
    if (!result.ok) {
      showToast(result.error || tManagerUi('refund_failed_notice'));
      return;
    }
    const netRefund = Math.max(0, remaining - (damageDeduction?.amountMajor ?? 0));
    showToast(`Refund of ${formatDepositInr(netRefund)} processed for ${target.studentName} via ${refundMode.toUpperCase()}!`);
    setRefundRef('');
    setRefundTarget(null);
  };

  const confirmDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deductionTarget) return;
    const target = deductionTarget;
    const remaining = Math.max(0, target.depositAmount - (target.deductionAmount || 0));
    const amt = Number(deductionAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > remaining) {
      showToast(tManagerUi('enter_valid_deduction_amount'));
      return;
    }
    const reasonText = deductionReason.trim() || 'Penalty';
    const result = await deductDeposit(target, amt, reasonText);
    if (!result.ok) {
      showToast(result.error || tManagerUi('deduction_failed_notice'));
      return;
    }
    showToast(`Deduction of ${formatDepositInr(amt)} logged for ${target.studentName} (${reasonText})!`);
    setDeductionTarget(null);
  };

  if (isLoading && depositsList.length === 0) {
    return <ManagerFinanceSecurityDepositsLoadingState />;
  }

  return (
    <div className="space-y-6" data-testid="manager-finance-security-deposits-page" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-11 px-3 py-1 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer"
          >
            {tManagerUi('retry_label')}
          </button>
        </div>
      )}
      <ManagerFinanceSecurityDepositsHeader
        title={tManagerUi('security_deposits')}
        subtitle={tManagerUi('review_student_security_deposit_records')}
        onCollectDeposit={() => setIsCollectOpen(true)}
        onExportCsv={() => {
          void exportDepositsCsv({
            status: statusFilter !== 'all' ? statusFilter : undefined,
            search: searchQuery.trim() || undefined,
          }).then((res) => {
            if (res.ok) showToast(`Exported ${res.count ?? 0} deposit records to CSV.`);
            else if (res.error) showToast(res.error);
          });
        }}
        onPrint={() => { if (typeof window !== 'undefined') window.print(); showToast('Security deposits summary report sent to printer / PDF.'); }}
      />

      <ManagerFinanceSecurityDepositsTimeHorizonBar timeHorizon={timeHorizon} onChangeTimeHorizon={setTimeHorizon} customStartDate={customStartDate} onCustomStartDateChange={setCustomStartDate} customEndDate={customEndDate} onCustomEndDateChange={setCustomEndDate} activeCount={filtered.length} invalidRangeMessage={isInvalidCustomRange ? tManagerUi('invalid_custom_date_range') : undefined} />
      <ManagerFinanceSecurityDepositsKpis deposits={timeFilteredDeposits} timeHorizonLabel={timeHorizonLabel} hasError={Boolean(error)} />

      {toastMessage ? (
        <div className="p-3 rounded-xl bg-success-bg border border-border text-success-text text-xs font-semibold flex items-center gap-2" role="status" aria-live="polite">
          <span>{toastMessage}</span>
        </div>
      ) : (
        <div className="sr-only" role="status" aria-live="polite">
          {tManagerUi('deposits_loaded_status', { count: filtered.length })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-surface border border-border">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input maxLength={100} id={searchInputId} name="searchQuery" type="search" placeholder="Search student or Smart ID..." aria-label="Search student or Smart ID" className="mgr-input !pl-10 !pr-11 text-xs w-full focus-visible:ring-2 focus-visible:ring-focus-ring outline-none" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} />
          {searchQuery && (
            <button type="button" onClick={() => { setSearchQuery(''); setPage(0); }} className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg hover:bg-surface-hover motion-safe:transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title="Clear search" aria-label="Clear search">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <select id={statusSelectId} name="statusFilter" className="min-h-11 rounded-lg border border-border bg-input px-3 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer w-full sm:w-auto min-w-[130px] outline-none" value={statusFilter} onChange={(e) => { setUrlFilter('status', e.target.value); setPage(0); }} aria-label={tManagerUi('all_status')}>
          <option value="all">{tManagerUi('all_status')}</option>
          <option value="held">{tManagerUi('held')}</option>
          <option value="refunded">{tManagerUi('refunded')}</option>
          <option value="forfeited">{tManagerUi('forfeited')}</option>
        </select>
        {(statusFilter !== 'all' || searchQuery.trim() !== '') && (
          <button type="button" onClick={() => { setSearchQuery(''); setUrlFilter('status', 'all'); setPage(0); }} className="min-h-11 w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm outline-none motion-safe:transition-colors">
            <X size={13} /> Reset Filters
          </button>
        )}
      </div>

      <ManagerFinanceSecurityDepositsTable
        filtered={filtered} paginated={paginated} formatCurrency={formatCurrency} renderSortableHeader={renderSortableHeader}
        onOpenRefund={(d) => { setRefundTarget(d); setRefundRef(''); }} onOpenDeduct={(d) => { setDeductionTarget(d); setDeductionAmount(''); setDeductionReason('Locker Key Lost'); }}
        startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1} endItem={Math.min((effectivePage + 1) * pageSize, totalRows)} totalRows={totalRows}
        effectivePage={effectivePage} pageCount={pageCount} onPrevPage={() => setPage(effectivePage - 1)} onNextPage={() => setPage(effectivePage + 1)}
        labels={{ student: tManagerUi('student'), depositInr: tManagerUi('deposit_inr'), status: tManagerUi('status'), collectedBy: tManagerUi('collected_by'), collectedDate: tManagerUi('collected_date'), deductionInr: tManagerUi('deduction_inr'), deductionReason: tManagerUi('deduction_reason'), refundedDate: tManagerUi('refunded_date'), actions: tManagerUi('actions'), noDeposits: tManagerUi('no_security_deposits_found') }}
        translateStatus={(s) => tManagerUi(s)}
      />

      <ManagerFinanceSecurityDepositsCollectModal
        isOpen={isCollectOpen}
        onClose={() => setIsCollectOpen(false)}
        isSubmitting={isCollecting}
        todayIso={todayIso}
        onConfirmCollect={async (payload) => {
          const res = await collectDeposit(payload);
          if (!res.ok) return false;
          showToast(`Security deposit of ${formatDepositInr(payload.amountMajor)} collected via ${payload.mode}!`);
          return true;
        }}
      />
      <ManagerFinanceSecurityDepositsRefundModal refundTarget={refundTarget} onClose={() => setRefundTarget(null)} refundMode={refundMode} onRefundModeChange={setRefundMode} refundRef={refundRef} onRefundRefChange={setRefundRef} onConfirmRefund={confirmRefund} />
      <ManagerFinanceSecurityDepositsDeductionModal deductionTarget={deductionTarget} onClose={() => setDeductionTarget(null)} deductionReason={deductionReason} onDeductionReasonChange={setDeductionReason} deductionAmount={deductionAmount} onDeductionAmountChange={setDeductionAmount} onConfirmDeduction={confirmDeduction} />
    </div>
  );
}
