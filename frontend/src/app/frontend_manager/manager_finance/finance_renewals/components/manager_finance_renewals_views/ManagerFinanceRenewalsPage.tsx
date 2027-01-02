'use client';

import { ManagerFinanceRenewalsLoadingState } from '@/app/frontend_manager/manager_finance/finance_renewals/components/ManagerFinanceRenewalsLoadingState';
import ManagerFinanceRenewalsNativeTable from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_table_parts/ManagerFinanceRenewalsNativeTable';
import ManagerFinanceRenewalsAlertBanner from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsAlertBanner';
import { ManagerFinanceRenewalsBulkNotifyModal } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkNotifyModal';
import { ManagerFinanceRenewalsBulkWhatsAppModal } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsBulkWhatsAppModal';
import { ManagerFinanceRenewalsCheckoutModal } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsCheckoutModal';
import ManagerFinanceRenewalsFilterBar from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsFilterBar';
import ManagerFinanceRenewalsHeader from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsHeader';
import { buildRenewalColumns } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsTableColumns';
import ManagerFinanceRenewalsTimeHorizonBar, { type ManagerRenewalsTimeHorizon } from '@/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsTimeHorizonBar';
import { useManagerRenewalsFormatting } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/ManagerFinanceRenewalsFormattingHook';
import { useManagerFinanceRenewalsActions } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsActions';
import { useManagerFinanceRenewalsConfirm } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsConfirm';
import { useManagerFinanceRenewalsData, type RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsData';
import { useManagerFinanceRenewalsTransfers } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsTransfers';
import { useManagerRenewalsUrlFilters } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsUrlFilters';
import type { FilterType, ManagerFinanceRenewalsRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsComponentTypes';
import { MANAGER_FINANCE_RENEWALS_API } from '@/app/frontend_manager/manager_finance/finance_renewals/config/manager_finance_renewals.url_config';
import { useScopedShiftNames } from '@/lib/useScopedShiftNames';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { CheckCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState } from 'react';

const URL_FILTERS = { filter: { defaultValue: 'expiring_7', allowedValues: ['all', 'expired', 'expiring_7', 'expiring_15'] } } as const;

export default function ManagerFinanceRenewalsPage(_routeQuery: ManagerFinanceRenewalsRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_renewals.ui');
  const { confirm, dialog: renewalsConfirmDialog } = useManagerFinanceRenewalsConfirm();
  const { formatCurrency, formatDate } = useManagerRenewalsFormatting();
  const { values: urlFilters, setValue: setUrlFilter } = useManagerRenewalsUrlFilters(URL_FILTERS);
  const filter = urlFilters.filter as FilterType;
  const [searchQuery, setSearchQuery] = useState(_routeQuery.name ?? _routeQuery.smartId ?? '');
  const { renewalsList, setRenewalsList, refreshRenewals, refetch, isLoading, error } = useManagerFinanceRenewalsData({ filter });
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const [bulkWhatsAppScope, setBulkWhatsAppScope] = useState<RenewalListRecord[]>([]);
  const [bulkNotifyChannel, setBulkNotifyChannel] = useState<'SMS' | 'EMAIL' | null>(null);
  const [checkoutMember, setCheckoutMember] = useState<RenewalListRecord | null>(null);
  const [linkedFineId, setLinkedFineId] = useState<string | undefined>(_routeQuery.fineId);
  const [shiftFilters, setShiftFilters] = useState<string[]>([]);
  const [planFilter, setPlanFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState('all');
  const [timeHorizon, setTimeHorizon] = useState<ManagerRenewalsTimeHorizon>('all');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isInvalidCustomDateRange = timeHorizon === 'custom' && Boolean(customStartDate && customEndDate && customStartDate > customEndDate);
  const horizonFiltered = useMemo(() => renewalsList.filter((r) => {
    if (timeHorizon === 'today') return r.daysLeft <= 0;
    if (timeHorizon === 'this_week') return r.daysLeft <= 7;
    if (timeHorizon === 'this_month') return r.daysLeft <= 30;
    if (timeHorizon === 'custom') {
      if (isInvalidCustomDateRange) return false;
      const exp = (r.expiryDate ?? '').slice(0, 10);
      if (!exp) return false;
      if (customStartDate && exp < customStartDate) return false;
      if (customEndDate && exp > customEndDate) return false;
      return true;
    }
    return true;
  }), [renewalsList, timeHorizon, customStartDate, customEndDate, isInvalidCustomDateRange]);

  const expiringCritical = useMemo(() => horizonFiltered.filter((r) => r.daysLeft <= 3 && r.daysLeft >= 0), [horizonFiltered]);
  const expiredCount = useMemo(() => horizonFiltered.filter((r) => r.daysLeft < 0 || String(r.status).toLowerCase() === 'expired').length, [horizonFiltered]);
  const pastGraceList = useMemo(() => renewalsList.filter((r) => r.daysLeft < -3 && !r.isSeatReleased), [renewalsList]);

  const visible = useMemo(() => horizonFiltered.filter((r) => {
    if (filter === 'expired') return r.daysLeft < 0 || String(r.status).toLowerCase() === 'expired';
    if (filter === 'expiring_7') return r.daysLeft >= 0 && r.daysLeft <= 7;
    if (filter === 'expiring_15') return r.daysLeft >= 0 && r.daysLeft <= 15;
    return true;
  }), [horizonFiltered, filter]);

  const searchedRenewals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const wantedShifts = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
    return visible.filter((r) => {
      const rowTokens = splitIndividualFilterTokens([r.shift]).map((t) => t.toLowerCase());
      const matchShift = wantedShifts.size === 0 || rowTokens.some((tok) => wantedShifts.has(tok));
      const matchPlan = planFilter === 'all' || r.plan.trim().toLowerCase() === planFilter.trim().toLowerCase();
      const matchDue = dueFilter === 'all' || (dueFilter === 'due_only' ? Number(r.due) > 0 : true);
      const matchQ = !q || r.studentName.toLowerCase().includes(q) || r.smartId.toLowerCase().includes(q) || r.plan.toLowerCase().includes(q) || r.shift.toLowerCase().includes(q);
      return matchShift && matchPlan && matchDue && matchQ;
    });
  }, [visible, searchQuery, shiftFilters, planFilter, dueFilter]);

  const apiShiftNames = useScopedShiftNames(MANAGER_FINANCE_RENEWALS_API.SHIFTS, 'manager_renewals', 'manager');
  const shiftOptions = useMemo(() => splitIndividualFilterTokens([...apiShiftNames, ...renewalsList.map((r) => r.shift)]).sort((a, b) => a.localeCompare(b)), [apiShiftNames, renewalsList]);
  const planOptions = useMemo(() => Array.from(new Set(renewalsList.map((r) => r.plan.trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)), [renewalsList]);
  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || shiftFilters.length > 0 || planFilter !== 'all' || dueFilter !== 'all' || filter !== 'expiring_7');

  const translateShift = useCallback(
    (v: string) => (v === 'Morning' ? tManagerUi('morning') : v === 'Evening' ? tManagerUi('evening') : v === 'Full Day' ? tManagerUi('full_day') : v),
    [tManagerUi],
  );
  const translatePlanTier = useCallback(
    (v: string) => (v === 'Basic' ? tManagerUi('basic_tier') : v === 'Premium' ? tManagerUi('premium_tier') : v === 'Elite' ? tManagerUi('elite_tier') : v),
    [tManagerUi],
  );

  const validCustomRange = timeHorizon === 'custom' && !(customStartDate && customEndDate && customStartDate > customEndDate);
  const { handleExportCsv, handleFileChange } = useManagerFinanceRenewalsTransfers({
    filter, searchQuery, planFilter, shiftFilter: shiftFilters.length > 0 ? shiftFilters.join(',') : 'all', dueFilter,
    dateFrom: validCustomRange ? customStartDate : undefined,
    dateTo: validCustomRange ? customEndDate : undefined,
    refetch, setFeedbackMsg,
  });

  const handleWhatsAppAll = () => { setBulkWhatsAppScope(searchedRenewals); setIsBulkWhatsAppOpen(true); };
  const handleSend3DayReminders = () => {
    const critical = renewalsList.filter((r) => r.daysLeft <= 3);
    setBulkWhatsAppScope(critical.length > 0 ? critical : renewalsList);
    setIsBulkWhatsAppOpen(true);
  };

  const { handleAutoReleaseSeats, handleReleaseSingleSeat, submitRenewalCheckout, handleRemindStudent, isRenewing } = useManagerFinanceRenewalsActions({
    renewalsList, setRenewalsList, pastGraceList, confirm, setFeedbackMsg, refreshRenewals, tManagerUi,
    onFineSettled: () => setLinkedFineId(undefined),
  });

  const handleOpenRenewModal = useCallback((id: number | string) => {
    const match = renewalsList.find((item) => String(item.id) === String(id)) ?? null;
    setCheckoutMember(match);
  }, [renewalsList]);

  const colDefs = useMemo(
    () => buildRenewalColumns({
      tManagerUi, translateShift, translatePlanTier, formatDate, formatCurrency,
      onRenewStudent: (id) => handleOpenRenewModal(id), onRemindStudent: handleRemindStudent, onReleaseSeat: handleReleaseSingleSeat,
    }),
    [tManagerUi, translateShift, translatePlanTier, formatDate, formatCurrency, handleOpenRenewModal, handleRemindStudent, handleReleaseSingleSeat],
  );

  if (isLoading && renewalsList.length === 0) return <ManagerFinanceRenewalsLoadingState />;

  return (
    <>
      {renewalsConfirmDialog}
      <div className="space-y-6" data-route-view={_routeQuery.view} data-route-id={_routeQuery.id}>
        <ManagerFinanceRenewalsHeader
          renewalsTitle={tManagerUi('renewals')} renewalsSubtitle={tManagerUi('track_upcoming_and_overdue_membership_renewals')}
          sampleWarningText={tManagerUi('renewals_queue_displays_sample_membership_records_for_l_36ae94')}
          importLabel={tManagerUi('import')} waAllLabel={tManagerUi('wa_all')} emailAllLabel={tManagerUi('email_all')} remindAllLabel={tManagerUi('remind_all')}
          hasVisibleRows={visible.length > 0} onImportClick={() => fileInputRef.current?.click()} onExportCsv={() => void handleExportCsv()}
          onPrint={() => window.print()} onWhatsAppAll={handleWhatsAppAll} onEmailAll={() => setBulkNotifyChannel('EMAIL')}
          onRemindAll={() => setBulkNotifyChannel('SMS')} fileInputRef={fileInputRef} onFileChange={handleFileChange}
        />

        {error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
            <span>{error}</span>
            <button type="button" onClick={() => void refetch()} className="min-h-11 px-3 py-1 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer">{tManagerUi('retry_label')}</button>
          </div>
        )}

        <ManagerFinanceRenewalsTimeHorizonBar
          timeHorizon={timeHorizon}
          onChangeTimeHorizon={(h) => {
            setTimeHorizon(h);
            if (h === 'all') setUrlFilter('filter', 'all');
          }}
          customStartDate={customStartDate}
          onCustomStartDateChange={setCustomStartDate} customEndDate={customEndDate} onCustomEndDateChange={setCustomEndDate} activeCount={visible.length}
        />

        {isInvalidCustomDateRange && (
          <div role="alert" className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm font-medium text-danger-text">
            {tManagerUi('invalid_custom_date_range')}
          </div>
        )}

        <ManagerFinanceRenewalsAlertBanner
          expiringCount={expiringCritical.length} expiredCount={expiredCount} pastGraceCount={pastGraceList.length}
          onSendDueReminders={handleWhatsAppAll} onSend3DayReminders={handleSend3DayReminders} onAutoReleaseSeats={handleAutoReleaseSeats}
        />

        {linkedFineId && (
          <div role="status" className="p-3 bg-primary-subtle border border-border-focus text-primary-text rounded-lg text-sm flex items-center justify-between gap-2">
            <span>Linked fine <span className="font-mono font-semibold">{linkedFineId}</span> can be settled from the Renew modal.</span>
            <button type="button" onClick={() => setLinkedFineId(undefined)} className="min-h-11 px-3 py-1 rounded border border-border bg-card text-text-primary text-xs font-semibold hover:bg-surface-hover cursor-pointer">Clear</button>
          </div>
        )}
        {feedbackMsg && (
          <div role="status" aria-live="polite" className="p-3 bg-success-bg border border-border text-success-text rounded-lg text-sm flex items-center justify-between gap-2">
            <div className="flex items-center gap-2"><CheckCircle size={16} aria-hidden="true" /><span>{feedbackMsg}</span></div>
            <button type="button" onClick={() => setFeedbackMsg(null)} className="min-h-11 px-2 text-xs font-semibold hover:underline cursor-pointer">{tManagerUi('dismiss_label')}</button>
          </div>
        )}

        <ManagerFinanceRenewalsFilterBar
          filter={filter} onFilterChange={(f) => setUrlFilter('filter', f)} searchQuery={searchQuery} onSearchQueryChange={setSearchQuery}
          shiftFilters={shiftFilters} onShiftFiltersChange={setShiftFilters} shiftOptions={shiftOptions}
          planFilter={planFilter} onPlanFilterChange={setPlanFilter} planOptions={planOptions}
          dueFilter={dueFilter} onDueFilterChange={setDueFilter}
          onResetFilters={() => { setSearchQuery(''); setShiftFilters([]); setPlanFilter('all'); setDueFilter('all'); setUrlFilter('filter', 'expiring_7'); }}
          hasActiveFilters={hasActiveFilters} searchedCount={searchedRenewals.length} totalVisibleCount={visible.length} tManagerUi={(k) => tManagerUi(k)}
        />

        <div className="fin-card overflow-hidden">
          <ManagerFinanceRenewalsNativeTable
            columns={colDefs} rows={searchedRenewals} getRowKey={(row) => String(row.id)}
            emptyMessage={searchQuery ? 'No renewals matching active search criteria.' : tManagerUi('no_renewals_found')}
            labels={{ previous: tManagerUi('previous_page'), next: tManagerUi('next_page') }}
          />
        </div>

        <ManagerFinanceRenewalsCheckoutModal
          member={checkoutMember} linkedFineId={linkedFineId} isSubmitting={isRenewing}
          onClose={() => setCheckoutMember(null)}
          onConfirm={async (payload) => { const ok = await submitRenewalCheckout(payload); if (ok) setCheckoutMember(null); }}
        />

        <ManagerFinanceRenewalsBulkWhatsAppModal
          isOpen={isBulkWhatsAppOpen} onClose={() => setIsBulkWhatsAppOpen(false)}
          renewals={bulkWhatsAppScope.length > 0 ? bulkWhatsAppScope : searchedRenewals} onComplete={() => setIsBulkWhatsAppOpen(false)}
        />

        {bulkNotifyChannel && (
          <ManagerFinanceRenewalsBulkNotifyModal
            isOpen={Boolean(bulkNotifyChannel)} channel={bulkNotifyChannel} renewals={searchedRenewals} onClose={() => setBulkNotifyChannel(null)}
            onDispatched={(res) => {
              const modeLabel = res.deliveryMode === 'provider_configured_queued' ? 'provider queued' : 'outbox queued';
              setFeedbackMsg(`${res.channel} dispatch: ${res.queuedCount} queued, ${res.skippedCount} skipped — ${modeLabel}.`);
            }}
          />
        )}
      </div>
    </>
  );
}
