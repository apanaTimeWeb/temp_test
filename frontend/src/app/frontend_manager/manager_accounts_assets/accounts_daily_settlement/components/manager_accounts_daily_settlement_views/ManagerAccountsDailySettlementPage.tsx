'use client';
// RESPONSIBILITY: Orchestrates daily settlement views, URL-synced filters, async states, and section error boundaries.

import { ManagerAccountsDailySettlementEmptyState } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/ManagerAccountsDailySettlementEmptyState';
import { ManagerAccountsDailySettlementLoadingState } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/ManagerAccountsDailySettlementLoadingState';
import { ManagerAccountsDailySettlementSectionErrorBoundary } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/ManagerAccountsDailySettlementSectionErrorBoundary';
import ManagerAccountsDailySettlementConfirmModal from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementConfirmModal';
import { ManagerAccountsDailySettlementDenominationAndHandoverModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_dialogs/ManagerAccountsDailySettlementDenominationAndHandoverModal';
import { createManagerAccountsDailySettlementColumns } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_table_parts/ManagerAccountsDailySettlementColumns';
import ManagerAccountsDailySettlementNativeTable from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_table_parts/ManagerAccountsDailySettlementNativeTable';
import { ManagerAccountsDailySettlementDetailsModal } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementDetailsModal';
import { ManagerAccountsDailySettlementHeader } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementHeader';
import { ManagerAccountsDailySettlementKpis } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementKpis';
import ManagerAccountsDailySettlementTimeHorizonBar from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementTimeHorizonBar';
import { ManagerAccountsDailySettlementToolbar } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementToolbar';
import { useManagerAccountsDailySettlementData } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementData';
import {
  isWithinSettlementHorizon,
  useManagerAccountsDailySettlementFilters,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementFilters';
import { useManagerDailySettlementCurrencyFormatter } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/ManagerAccountsDailySettlementFormattingHook';
import { toManagerDailySettlementMinorUnits } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementFormatting';
import type { Entry } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementComponentTypes';
import type { ManagerAccountsDailySettlementMainProps } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/types/ManagerAccountsDailySettlementMainTypes';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerAccountsDailySettlementPage({ view, id }: ManagerAccountsDailySettlementMainProps) {
  const tUi = useTranslations('manager.manager_daily_settlement.ui');
  const tErrors = useTranslations('manager.manager_daily_settlement.errors');
  const locale = useLocale();
  const formatCurrency = useManagerDailySettlementCurrencyFormatter();
  const filters = useManagerAccountsDailySettlementFilters();

  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingSettlementShift, setPendingSettlementShift] = useState<string | null>(null);
  const [selectedAuditEntry, setSelectedAuditEntry] = useState<Entry | null>(null);
  const [isDenominationModalOpen, setIsDenominationModalOpen] = useState(false);
  const [activeDenominationEntry, setActiveDenominationEntry] = useState<Entry | null>(null);

  const data = useManagerAccountsDailySettlementData(filters.queryDate);

  const dateScopeLabel = useMemo(() => {
    const map: Record<string, string> = {
      all: tUi('horizon_all'), today: tUi('horizon_today'), yesterday: tUi('horizon_yesterday'),
      this_week: tUi('horizon_this_week'), this_month: tUi('horizon_this_month'), custom: filters.settlementDate,
    };
    return map[filters.timeHorizon] ?? tUi('horizon_all');
  }, [filters.timeHorizon, filters.settlementDate, tUi]);

  const horizonEntries = useMemo(
    () => data.entries.filter((e) => isWithinSettlementHorizon(e.settlementDate, filters.timeHorizon)),
    [data.entries, filters.timeHorizon],
  );

  const filteredEntries = useMemo(() => {
    const q = filters.debouncedSearch.trim().toLowerCase();
    const wantedShifts = new Set(filters.shiftFilters.map((s) => s.trim().toLowerCase()));
    return horizonEntries.filter((e) => {
      const matchStatus = filters.statusFilter === 'all' || e.status === filters.statusFilter;
      const entryTokens = splitIndividualFilterTokens([e.shift]).map((t) => t.toLowerCase());
      const matchShift = wantedShifts.size === 0 || entryTokens.some((tok) => wantedShifts.has(tok));
      const matchQ = !q || e.shift.toLowerCase().includes(q) || e.settledBy.toLowerCase().includes(q) || e.status.toLowerCase().includes(q);
      return matchStatus && matchShift && matchQ;
    });
  }, [horizonEntries, filters.debouncedSearch, filters.statusFilter, filters.shiftFilters]);

  const settledCount = horizonEntries.filter((e) => e.status === 'settled').length;
  const pendingCount = horizonEntries.filter((e) => e.status === 'pending').length;
  const varianceCount = horizonEntries.filter((e) => e.status === 'variance').length;
  // U30-B09: Aggregate displayed entries for multi-day/all horizons so KPIs match the table scope (not just today).
  const isRangeView =
    filters.timeHorizon === 'all' ||
    filters.timeHorizon === 'this_week' ||
    filters.timeHorizon === 'this_month';
  const totalCash = !isRangeView && data.kpis ? data.kpis.totalCashCollected : horizonEntries.reduce((s, e) => s + e.cashCollected, 0);
  const totalUpi = !isRangeView && data.kpis ? data.kpis.totalUpiCollected : horizonEntries.reduce((s, e) => s + e.upiCollected, 0);
  const totalExp = !isRangeView && data.kpis ? data.kpis.totalExpenses : horizonEntries.reduce((s, e) => s + e.expenses, 0);
  const netSurplus = !isRangeView && data.kpis ? data.kpis.netClosingBalance : horizonEntries.reduce((s, e) => s + e.closingBalance, 0);

  const handleSyncBalances = useCallback(async () => {
    setIsSyncing(true);
    try {
      await data.syncBalances();
      toast.success(tUi('toast_sync_success'), { id: 'manager-settlement-sync-balances' });
    } catch (err) {
      const safeMsg = err instanceof Error && err.message.trim().length > 0 ? err.message : tErrors('LOAD_FAILED');
      toast.error(safeMsg, { id: 'manager-settlement-sync-balances' });
    } finally {
      setIsSyncing(false);
    }
  }, [data, tUi, tErrors]);

  const handleConfirmSettleShift = useCallback(async () => {
    if (!pendingSettlementShift) return;
    const settled = await data.confirmSettleShift(pendingSettlementShift);
    if (!settled) return;
    if (selectedAuditEntry && selectedAuditEntry.shift === pendingSettlementShift) setSelectedAuditEntry(settled);
    setPendingSettlementShift(null);
  }, [pendingSettlementShift, data, selectedAuditEntry]);

  const colDefs = useMemo(
    () =>
      createManagerAccountsDailySettlementColumns({
        labels: {
          shift: tUi('shift'), opening: tUi('opening_inr'), cash: tUi('cash_inr'), upi: tUi('upi_inr'),
          expenses: tUi('expenses_inr'), closing: tUi('closing_inr'), settledBy: tUi('settled_by'),
          status: tUi('status'), completed: tUi('completed'), pending: tUi('pending'), variance: tUi('status_variance'),
          action: tUi('action'), settleShift: tUi('settle_shift'), verified: tUi('verified'),
          settleShiftTitle: (shift) => tUi('settle_shift_title', { shift }),
          viewAuditTitle: (shift) => tUi('view_audit_details_title', { shift }),
          viewAuditAria: (shift) => tUi('view_audit_details', { shift }),
        },
        formatCurrency,
        onSettleShift: (shiftName) => setPendingSettlementShift(shiftName),
        onViewDetails: (entry) => setSelectedAuditEntry(entry),
      }),
    [tUi, formatCurrency],
  );

  if (data.isLoading && data.entries.length === 0) {
    return <div data-route-view={view} data-route-id={id}><ManagerAccountsDailySettlementLoadingState /></div>;
  }

  return (
    <div className="space-y-6 min-w-0" data-route-view={view} data-route-id={id}>
      <ManagerAccountsDailySettlementHeader
        title={tUi('daily_settlement')} subtitle={tUi('shift_wise_cash_upi_reconciliation')}
        filteredCount={filteredEntries.length} dateScopeLabel={dateScopeLabel}
        isSyncing={isSyncing} isExporting={data.isExporting}
        onSyncBalances={() => { void handleSyncBalances(); }}
        onExportCsv={() => { void data.exportServerCsv(); }}
        onOpenDenomination={() => {
          // U30-B12: Prefer an open pending/variance shift rather than blindly selecting filteredEntries[0] (which may be APPROVED).
          const openShift =
            filteredEntries.find((e) => e.status === 'pending') ||
            filteredEntries.find((e) => e.status === 'variance') ||
            horizonEntries.find((e) => e.status !== 'settled') ||
            filteredEntries[0] ||
            horizonEntries[0] ||
            null;
          setActiveDenominationEntry(openShift);
          setIsDenominationModalOpen(true);
        }}
      />

      <ManagerAccountsDailySettlementTimeHorizonBar
        timeHorizon={filters.timeHorizon} onChangeTimeHorizon={filters.setTimeHorizon}
        settlementDate={filters.settlementDate} onSettlementDateChange={filters.setSettlementDate}
        sampleDateLabel={tUi('sample_settlement_date')}
      />

      <ManagerAccountsDailySettlementSectionErrorBoundary sectionName="kpis" fallbackTitle={tErrors('KPI_SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        {data.isKpisError ? (
          <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warning bg-warning-bg px-4 py-2.5 text-xs text-warning-text">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />
              <span>{data.kpisError || tErrors('KPI_LOAD_FAILED')}</span>
            </div>
            <button type="button" onClick={() => { void handleSyncBalances(); }} className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-warning bg-card px-3 py-1 font-semibold text-warning-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
              <RotateCcw size={18} strokeWidth={2} aria-hidden="true" /><span>{tErrors('RETRY')}</span>
            </button>
          </div>
        ) : null}
        <ManagerAccountsDailySettlementKpis
          totalCash={totalCash} totalUpi={totalUpi} totalExp={totalExp} netSurplus={netSurplus}
          isError={(!isRangeView && data.isKpisError) || (isRangeView && data.isError)}
          dateScopeLabel={dateScopeLabel} formatCurrency={formatCurrency}
          pendingCount={!isRangeView && data.kpis != null ? (data.kpis.pendingApprovalCount ?? data.kpis.pendingCount) : pendingCount}
          settledCount={!isRangeView && data.kpis != null ? data.kpis.settledCount : settledCount}
          activeStatusFilter={filters.statusFilter} onSelectStatusFilter={filters.setStatusFilter}
          labels={{ cashCollected: tUi('cash_collected'), upiCollected: tUi('upi_collected'), expenses: tUi('expenses'), net: tUi('net') }}
        />
      </ManagerAccountsDailySettlementSectionErrorBoundary>

      <ManagerAccountsDailySettlementSectionErrorBoundary sectionName="table" fallbackTitle={tErrors('TABLE_SECTION_ERROR')} retryLabel={tErrors('RETRY')}>
        <div className="p-4 sm:p-5 space-y-4 rounded-2xl border border-border bg-card shadow-card">
          <ManagerAccountsDailySettlementToolbar
            filteredCount={filteredEntries.length} totalCount={horizonEntries.length} dateScopeLabel={dateScopeLabel}
            searchQuery={filters.searchQuery} setSearchQuery={filters.setSearchQuery}
            statusFilter={filters.statusFilter} setStatusFilter={filters.setStatusFilter}
            shiftFilters={filters.shiftFilters} setShiftFilters={filters.setShiftFilters}
            availableShifts={data.availableShifts}
            hasActiveFilters={filters.hasActiveFilters} onResetFilters={filters.resetFilters}
            counts={{ all: horizonEntries.length, settled: settledCount, pending: pendingCount, variance: varianceCount }}
          />
          {data.isError ? (
            <div role="alert" className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger bg-danger-bg p-8 text-center">
              <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
              <p className="text-sm font-semibold text-danger-text">{data.error || tErrors('LOAD_FAILED')}</p>
              <button type="button" onClick={() => { void handleSyncBalances(); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">
                <RotateCcw size={18} strokeWidth={2} aria-hidden="true" /><span>{tErrors('RETRY')}</span>
              </button>
            </div>
          ) : filteredEntries.length === 0 ? (
            <ManagerAccountsDailySettlementEmptyState
              title={filters.debouncedSearch.trim() ? tUi('empty_search_title') : tUi('empty_date_title', { scope: dateScopeLabel })}
              subtitle={tUi('empty_subtext')}
              resetLabel={filters.hasActiveFilters || filters.timeHorizon !== 'all' ? tUi('reset_all_filters') : undefined}
              onReset={filters.hasActiveFilters || filters.timeHorizon !== 'all' ? () => { filters.resetFilters(); filters.setTimeHorizon('all'); } : undefined}
            />
          ) : (
            <ManagerAccountsDailySettlementNativeTable
              getRowKey={(row) => String(row.id)} rows={filteredEntries} columns={colDefs}
              labels={{
                previous: tUi('previous_page'), next: tUi('next_page'), rowsPerPage: tUi('rows_per_page'),
                range: (start, end, total) => tUi('showing_results', { start, end, total }),
                pageOf: (current, total) => tUi('page_of', { current, total }),
                sortBy: (column, direction) => tUi('sort_by_aria', { column, direction }),
                ascending: tUi('sort_ascending'), descending: tUi('sort_descending'), unsorted: tUi('sort_unsorted'),
              }}
            />
          )}
        </div>
      </ManagerAccountsDailySettlementSectionErrorBoundary>

      <ManagerAccountsDailySettlementConfirmModal isOpen={Boolean(pendingSettlementShift)} shiftName={pendingSettlementShift} isSubmitting={data.isSettling} onConfirm={() => { void handleConfirmSettleShift(); }} onCancel={() => { if (!data.isSettling) setPendingSettlementShift(null); }} />
      <ManagerAccountsDailySettlementDetailsModal isOpen={Boolean(selectedAuditEntry)} entry={selectedAuditEntry} dateScopeLabel={dateScopeLabel} formatCurrency={formatCurrency} onClose={() => setSelectedAuditEntry(null)} onSettleShift={(shiftName) => setPendingSettlementShift(shiftName)} />
      <ManagerAccountsDailySettlementDenominationAndHandoverModal
        isOpen={isDenominationModalOpen} entry={activeDenominationEntry}
        availableShifts={data.availableShifts}
        defaultSettlementDate={filters.queryDate || filters.settlementDate}
        branchLabel={data.branchLabel} defaultManagerName={data.sessionManagerName}
        formatCurrency={formatCurrency} onClose={() => setIsDenominationModalOpen(false)}
        onConfirmSettlement={async ({ handoverToOwner, retainedFloat, ownerName, managerName, shiftName, settlementDate: chosenDate, bankReferenceNumber, managerNotes }) => {
          const targetShift = activeDenominationEntry?.shift || shiftName;
          if (!targetShift) { toast.error(tUi('denom_no_entry_warning'), { id: 'manager-settlement-missing-shift' }); return false; }
          const cur = activeDenominationEntry?.currency ?? 'INR';
          const settled = await data.confirmSettleShift(targetShift, {
            settlementDate: activeDenominationEntry?.settlementDate || chosenDate || filters.queryDate || undefined,
            actualHandoverCashMinor: Math.max(0, toManagerDailySettlementMinorUnits(handoverToOwner, cur, locale)),
            retainedFloatMinor: Math.max(0, toManagerDailySettlementMinorUnits(Number.isFinite(retainedFloat) ? retainedFloat : 0, cur, locale)),
            managerName: managerName || ownerName, bankReferenceNumber, managerNotes,
          });
          return Boolean(settled);
        }}
      />
    </div>
  );
}
