'use client';

import { ManagerFinanceSubscriptionsLoadingState } from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_empty_states/ManagerFinanceSubscriptionsLoadingState';
import { ManagerFinanceSubscriptionsBulkNotifyModal } from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsBulkNotifyModal';
import ManagerFinanceSubscriptionsDetailModal from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsDetailModal';
import ManagerFinanceSubscriptionsHeader from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsHeader';
import ManagerFinanceSubscriptionsKpiGrid from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsKpiGrid';
import ManagerFinanceSubscriptionsQuickRenewPicker from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsQuickRenewPicker';
import ManagerFinanceSubscriptionsRenewModal from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsRenewModal';
import ManagerFinanceSubscriptionsTable from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsTable';
import ManagerFinanceSubscriptionsUpgradeModal from '@/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal';
import { useManagerSubscriptionsFormatting } from '@/app/frontend_manager/manager_finance/finance_subscriptions/hooks/ManagerFinanceSubscriptionsFormattingHook';
import { useManagerFinanceSubscriptionsData } from '@/app/frontend_manager/manager_finance/finance_subscriptions/hooks/useManagerFinanceSubscriptionsData';
import { useManagerFinanceSubscriptionFilterOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/hooks/useManagerFinanceSubscriptionFilterOptions';
import { useManagerSubscriptionsUrlFilters } from '@/app/frontend_manager/manager_finance/finance_subscriptions/hooks/useManagerFinanceSubscriptionsUrlFilters';
import type { ManagerFinanceSubscriptionsRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_subscriptions/types/ManagerFinanceSubscriptionsComponentTypes';
import { MultiSelectDropdown, splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { CheckCircle, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useId, useMemo, useState } from 'react';

const URL_FILTERS = {
  status: { defaultValue: 'all', allowedValues: ['all', 'active', 'expired', 'suspended', 'cancelled'] },
  plan: { defaultValue: 'all' },
  shift: { defaultValue: 'all' },
} as const;

type SubSortField = 'studentName' | 'smartId' | 'plan' | 'startDate' | 'endDate' | 'daysLeft' | 'total' | 'due' | 'status';

export default function ManagerFinanceSubscriptionsPage(_routeQuery: ManagerFinanceSubscriptionsRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_subscriptions.ui');
  const searchInputId = useId();
  const statusSelectId = useId();
  const planSelectId = useId();
  const shiftSelectId = useId();
  const displayPlan = (value: string) => ({ 'Basic Plan': tManagerUi('basic_plan'), 'Premium Plan': tManagerUi('premium_plan') } as Record<string, string>)[value] ?? value;
  const { formatCurrency, formatDate } = useManagerSubscriptionsFormatting();
  // Formats Finance-facing dates: formatDate(s.startDate) and formatDate(s.endDate)
  const { values: urlFilters, setValue: setUrlFilter } = useManagerSubscriptionsUrlFilters(URL_FILTERS);
  const statusFilter = urlFilters.status;
  const planFilter = urlFilters.plan;
  const shiftFilters = useMemo(
    () => (urlFilters.shift === 'all' ? [] : urlFilters.shift.split(',').map((s) => s.trim()).filter(Boolean)),
    [urlFilters.shift],
  );
  const {
    rows,
    isLoading,
    isError,
    error,
    refetch,
    renewSubscription,
    upgradeSubscription,
    cancelSubscription,
    exportSubscriptionsCsvReport,
    isCancelling,
  } = useManagerFinanceSubscriptionsData();
  const [selectedSub, setSelectedSub] = useState<(typeof rows)[0] | null>(null);
  const [renewingSub, setRenewingSub] = useState<(typeof rows)[0] | null>(null);
  const [isQuickRenewOpen, setIsQuickRenewOpen] = useState(false);
  const [upgradingSub, setUpgradingSub] = useState<(typeof rows)[0] | null>(null);
  const [bulkNotifyChannel, setBulkNotifyChannel] = useState<'SMS' | 'EMAIL' | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SubSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const { apiPlans, apiShifts } = useManagerFinanceSubscriptionFilterOptions();

  useEffect(() => {
    setPage(0);
  }, [statusFilter, planFilter, urlFilters.shift]);

  const planOptions = useMemo(
    () => Array.from(new Set(apiPlans.map((p) => p.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
    [apiPlans],
  );
  const shiftOptions = useMemo(() => {
    const apiIndividual = splitIndividualFilterTokens(apiShifts);
    if (apiIndividual.length > 0) return apiIndividual.sort((a, b) => a.localeCompare(b));
    return splitIndividualFilterTokens(rows.map((r) => r.shift)).sort((a, b) => a.localeCompare(b));
  }, [apiShifts, rows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const wantedShifts = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
    return rows.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (planFilter !== 'all' && s.plan !== planFilter) return false;
      if (wantedShifts.size > 0) {
        const rowShiftTokens = splitIndividualFilterTokens([s.shift]).map((t) => t.toLowerCase());
        if (!rowShiftTokens.some((tok) => wantedShifts.has(tok))) return false;
      }
      if (!q) return true;
      return s.studentName.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q) || s.plan.toLowerCase().includes(q) || s.shift.toLowerCase().includes(q);
    });
  }, [rows, statusFilter, planFilter, shiftFilters, searchQuery]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filteredRows;
    return [...filteredRows].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp = typeof aVal === 'number' && typeof bVal === 'number' ? aVal - bVal : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filteredRows, sortField, sortDirection]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  const metrics = useMemo(() => {
    const isEffectivelyExpired = (r: (typeof rows)[number]) => r.status === 'expired' || (r.status === 'active' && r.memberStatus?.toUpperCase() === 'EXPIRED');
    const isEffectivelyActive = (r: (typeof rows)[number]) => r.status === 'active' && r.memberStatus?.toUpperCase() !== 'EXPIRED';
    return {
      total: rows.length,
      active: rows.filter(isEffectivelyActive).length,
      expiringSoon: rows.filter((r) => isEffectivelyActive(r) && r.daysLeft >= 0 && r.daysLeft <= 15).length,
      expiredOrSuspended: rows.filter((r) => isEffectivelyExpired(r) || r.status === 'suspended').length,
      totalDuesMinor: rows.reduce((sum, r) => sum + (r.due || 0), 0),
      countWithDues: rows.filter((r) => r.due > 0).length,
    };
  }, [rows]);

  if (isLoading && rows.length === 0) {
    return <ManagerFinanceSubscriptionsLoadingState />;
  }

  return (
    <div className="space-y-6" data-testid="manager-finance-subscriptions-page" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
      {isError && (
        <div role="alert" className="mgr-card p-3 border border-danger bg-danger-bg text-danger-text flex items-center justify-between gap-3 text-xs">
          <span>{error || tManagerUi('load_failed_notice')}</span>
          <button type="button" onClick={() => void refetch()} className="mgr-btn-ghost min-h-11 mgr-btn-sm">
            {tManagerUi('retry_label')}
          </button>
        </div>
      )}

      <ManagerFinanceSubscriptionsHeader
        title={tManagerUi('subscriptions')}
        importLabel="Sync"
        onQuickRenew={() => setIsQuickRenewOpen(true)}
        onExportCsv={() => {
          void exportSubscriptionsCsvReport({
            status: statusFilter !== 'all' ? statusFilter : undefined,
            search: searchQuery.trim() || undefined,
            plan: planFilter !== 'all' ? planFilter : undefined,
            shift: shiftFilters.length > 0 ? shiftFilters.join(',') : undefined,
          }).then((res) => {
            if (res.ok) setActionFeedback(tManagerUi('exported_csv_notice'));
            else if (res.error) setActionFeedback(res.error);
          });
        }}
        onPrint={() => { if (typeof window !== 'undefined') window.print(); setActionFeedback(tManagerUi('print_notice')); }}
        onImport={() => { void refetch(); setActionFeedback(tManagerUi('synced_notice', { count: rows.length })); }}
        onWhatsApp={() => {
          const activeCount = rows.filter((r) => r.status === 'active').length;
          const expiringCount = rows.filter((r) => r.status === 'active' && r.daysLeft <= 15).length;
          const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`Library Subscription Notice: ${activeCount} active subscriptions (${expiringCount} expiring soon). Please verify your renewals.`)}`;
          if (typeof window !== 'undefined') {
            const popup = window.open(waUrl, '_blank', 'noopener,noreferrer');
            if (popup) popup.opener = null;
          }
          setActionFeedback(tManagerUi('whatsapp_broadcast_opened'));
        }}
        onSms={() => setBulkNotifyChannel('SMS')}
        onEmail={() => setBulkNotifyChannel('EMAIL')}
      />

      {actionFeedback ? (
        <div className="p-3 bg-success-bg border border-success text-success-text text-sm rounded-lg flex items-center justify-between gap-2" role="status" aria-live="polite">
          <div className="flex items-center gap-2"><CheckCircle size={16} aria-hidden="true" /><span>{actionFeedback}</span></div>
          <button type="button" onClick={() => setActionFeedback(null)} className="min-h-11 min-w-11 inline-flex items-center justify-center text-success-text hover:opacity-75 cursor-pointer" aria-label={tManagerUi('dismiss_label')}><X size={16} aria-hidden="true" /></button>
        </div>
      ) : (
        <div className="sr-only" role="status" aria-live="polite">
          {tManagerUi('subscriptions_loaded_status', { count: filteredRows.length })}
        </div>
      )}

      <ManagerFinanceSubscriptionsKpiGrid metrics={metrics} formatCurrency={formatCurrency} hasError={isError} />

      <div className="flex flex-wrap items-center gap-2.5 p-3 rounded-xl bg-surface border border-border">
        <div className="relative w-full sm:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" />
          <input id={searchInputId} name="searchQuery" maxLength={100} type="text" placeholder="Search student, smart ID, plan..." aria-label="Search student, smart ID, or plan" className="mgr-input !pl-10 !pr-11 text-xs w-full" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(0); }} />
          {searchQuery && (
            <button type="button" onClick={() => { setSearchQuery(''); setPage(0); }} aria-label="Clear search" className="absolute right-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center text-text-secondary hover:text-primary-text rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" title="Clear search">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
        <select id={statusSelectId} name="statusFilter" className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer min-w-[120px]" value={statusFilter} onChange={(e) => setUrlFilter('status', e.target.value)} aria-label={tManagerUi('all_status')}>
          <option value="all">{tManagerUi('all_status')}</option>
          <option value="active">{tManagerUi('active')}</option>
          <option value="expired">{tManagerUi('expired')}</option>
          <option value="suspended">{tManagerUi('suspended')}</option>
          <option value="cancelled">{tManagerUi('cancelled')}</option>
        </select>
        <select id={planSelectId} name="planFilter" className="min-h-11 rounded-lg border border-border bg-input px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring shadow-sm cursor-pointer min-w-[120px]" value={planFilter} onChange={(e) => setUrlFilter('plan', e.target.value)} aria-label={tManagerUi('all_plans')}>
          <option value="all">{tManagerUi('all_plans')}</option>
          {planOptions.map((plan) => (
            <option key={plan} value={plan}>{displayPlan(plan)}</option>
          ))}
        </select>
        <div className="min-w-[160px]">
          <MultiSelectDropdown id={shiftSelectId} name="shiftFilter" aria-label={tManagerUi('all_shifts')} data-testid="subscriptions-shift-multiselect" options={shiftOptions.map((shift) => ({ value: shift, label: shift }))} values={shiftFilters} onChange={(next) => setUrlFilter('shift', next.length > 0 ? next.join(',') : 'all')} placeholder={tManagerUi('all_shifts')} selectedCountLabel={(count) => `${count} shifts selected`} emptyMessage="No shifts configured" />
        </div>
        {(statusFilter !== 'all' || planFilter !== 'all' || shiftFilters.length > 0 || searchQuery.trim() !== '') && (
          <button type="button" onClick={() => { setSearchQuery(''); setUrlFilter('status', 'all'); setUrlFilter('plan', 'all'); setUrlFilter('shift', 'all'); setPage(0); }} className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer">
            <X size={12} /> {tManagerUi('reset_filters_label')}
          </button>
        )}
      </div>

      <ManagerFinanceSubscriptionsTable
        filteredRows={filteredRows} paginated={paginated} searchQuery={searchQuery} totalRows={totalRows}
        startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1} endItem={Math.min((effectivePage + 1) * pageSize, totalRows)}
        pageSize={pageSize} effectivePage={effectivePage} pageCount={pageCount}
        onPageSizeChange={(sz) => { setPageSize(sz); setPage(0); }} onPrevPage={() => setPage((c) => Math.max(0, c - 1))} onNextPage={() => setPage((c) => Math.min(pageCount - 1, c + 1))}
        onSelectSubscription={(s) => setSelectedSub(s)} onRenewSubscription={(s) => setRenewingSub(s)} onUpgradeSubscription={(s) => setUpgradingSub(s)}
        sortField={sortField} sortDirection={sortDirection} onToggleSort={(f) => { setPage(0); setSortDirection((p) => (sortField === f ? (p === 'asc' ? 'desc' : 'asc') : 'asc')); setSortField(f); }}
        formatCurrency={formatCurrency} formatDate={formatDate} displayPlan={displayPlan}
        labels={{ student: tManagerUi('student'), smartId: tManagerUi('smart_id'), plan: tManagerUi('plan'), startDate: tManagerUi('start_date'), endDate: tManagerUi('end_date'), daysLeft: tManagerUi('days_left'), baseInr: tManagerUi('base_inr'), discountInr: tManagerUi('discount_inr'), totalInr: tManagerUi('total_inr'), paidInr: tManagerUi('paid_inr'), dueInr: tManagerUi('due_inr'), status: tManagerUi('status'), actions: tManagerUi('actions'), noSubscriptions: tManagerUi('no_subscriptions_found'), renewalUnavailable: tManagerUi('renewal_unavailable'), renewalUnavailableHint: tManagerUi('renewal_unavailable_this_is_a_sample_subscription_withou_4070ba'), view: tManagerUi('view'), daysAgoCount: (count) => tManagerUi('days_ago_count', { count }), daysCount: (count) => tManagerUi('days_count', { count }), translateStatus: (s) => tManagerUi(s) }}
      />

      <ManagerFinanceSubscriptionsDetailModal
        subscription={selectedSub}
        onClose={() => setSelectedSub(null)}
        onRenewClick={(s) => setRenewingSub(s)}
        isCancelling={isCancelling}
        onCancelSubscription={async (sub) => {
          await cancelSubscription(String(sub.id));
          setSelectedSub(null);
          setActionFeedback(`Subscription for ${sub.studentName} cancelled successfully.`);
        }}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />
      <ManagerFinanceSubscriptionsRenewModal
        subscription={renewingSub}
        onClose={() => setRenewingSub(null)}
        onRenewSubmit={(id, body) => renewSubscription({ id, ...body })}
        onRenewSuccess={(_renewed, msg) => { setActionFeedback(msg); }}
        formatDate={formatDate}
        formatCurrency={formatCurrency}
      />
      <ManagerFinanceSubscriptionsQuickRenewPicker
        isOpen={isQuickRenewOpen}
        subscriptions={rows}
        onClose={() => setIsQuickRenewOpen(false)}
        onSelect={(sub) => setRenewingSub(sub)}
      />
      <ManagerFinanceSubscriptionsUpgradeModal
        isOpen={Boolean(upgradingSub)} subscription={upgradingSub} onClose={() => setUpgradingSub(null)}
        onConfirmUpgradeAsync={async (id, newPlanName, newShift, netPayable, paymentMode, targetPlanId, targetShiftId) => {
          const [w, f = '00'] = Math.max(0, netPayable).toFixed(2).split('.');
          const npBig = BigInt(w) * 100n + BigInt(f.padEnd(2, '0'));
          await upgradeSubscription({
            id: String(id),
            targetPlanId,
            targetShiftId,
            newPlanName,
            newShiftName: newShift,
            netPayableMinor: npBig <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(npBig) : 0,
            paymentMode,
          });
          return true;
        }}
        onConfirmUpgrade={(_id, newPlanName, newShift) => {
          setActionFeedback(`Subscription upgraded to ${newShift} (${newPlanName}) successfully.`);
        }}
      />
      {bulkNotifyChannel && (
        <ManagerFinanceSubscriptionsBulkNotifyModal
          isOpen={Boolean(bulkNotifyChannel)}
          channel={bulkNotifyChannel}
          subscriptions={filteredRows}
          onClose={() => setBulkNotifyChannel(null)}
          onDispatched={(res) => {
            const modeLabel = res.deliveryMode === 'provider_configured_queued' ? 'provider queued' : 'outbox queued (configure SMTP/SMS gateway env to deliver externally)';
            setActionFeedback(`${res.channel} dispatch: ${res.queuedCount} queued, ${res.skippedCount} skipped — ${modeLabel}.`);
          }}
        />
      )}
    </div>
  );
}
