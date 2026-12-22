// RESPONSIBILITY: Orchestrates daily settlement header, interactive KPIs, toolbar, table, and approval/discrepancy modals.
'use client';

import AdminAccountsDailySettlementApprovalModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementApprovalModal';
import AdminAccountsDailySettlementDiscrepancyModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementDiscrepancyModal';
import { AdminAccountsDailySettlementHeader } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementHeader';
import AdminAccountsDailySettlementKpis from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementKpis';
import AdminAccountsDailySettlementTable from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementTable';
import AdminAccountsDailySettlementToolbar from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementToolbar';
import { useAdminAccountsDailySettlementMutations } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementMutations';
import { useAdminAccountsDailySettlementState } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementState';
import {
  exportDailySettlementsCsv,
  exportDailySettlementsExcel,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import { printDailySettlementSummary } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementPrintSummary';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { format, subDays } from 'date-fns';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

export function AdminAccountsDailySettlementPage() {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const yesterdayStr = format(subDays(new Date(), 1), 'yyyy-MM-dd');
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [dateMode, setDateMode] = useState<'all' | 'today' | 'yesterday' | 'custom'>('all');

  const serverDateFilters = useMemo(() => {
    if (dateMode === 'all') return undefined;
    const target = dateMode === 'today' ? todayStr : dateMode === 'yesterday' ? yesterdayStr : selectedDate;
    return target && /^\d{4}-\d{2}-\d{2}$/.test(target) ? { startDate: target, endDate: target } : undefined;
  }, [dateMode, todayStr, yesterdayStr, selectedDate]);

  const {
    records,
    baseFilteredRecords,
    kpis,
    isLoading,
    isError,
    errorMessage,
    refetch,
    filteredRecords,
    tabFilter,
    setTabFilter,
    branchFilter,
    setBranchFilter,
    searchQuery,
    setSearchQuery,
    availableBranches,
    approvingRecord,
    setApprovingRecord,
    flaggingRecord,
    setFlaggingRecord,
  } = useAdminAccountsDailySettlementState(undefined, serverDateFilters);

  const { isSubmitting, handleApprove, handleFlagDiscrepancy } =
    useAdminAccountsDailySettlementMutations();

  const { selectedBranchId, selectedBranch, isAllBranches } = useAdminBranch();

  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranchFilter('ALL');
    } else {
      const matched = availableBranches.find(
        (b) =>
          b.id.toLowerCase() === selectedBranchId.toLowerCase() ||
          b.name.toLowerCase().includes(selectedBranch.name.toLowerCase()) ||
          selectedBranch.name.toLowerCase().includes(b.name.toLowerCase()),
      );
      setBranchFilter(matched ? matched.id : selectedBranchId);
    }
  }, [isAllBranches, selectedBranchId, selectedBranch, availableBranches, setBranchFilter]);

  const handleResetFilters = () => {
    setTabFilter('ALL');
    setBranchFilter('ALL');
    setSearchQuery('');
    setDateMode('all');
  };

  const matchesDateMode = (r: { date: string }) => {
    if (dateMode === 'all' || !r.date) return true;
    const target = dateMode === 'today' ? todayStr : dateMode === 'yesterday' ? yesterdayStr : selectedDate;
    return r.date === target;
  };
  const dateScopedBase = baseFilteredRecords.filter(matchesDateMode);
  const dateFilteredRecords = filteredRecords.filter(matchesDateMode);

  const parsedSelectedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : null;
  const formattedCustomDate =
    parsedSelectedDate && !Number.isNaN(parsedSelectedDate.getTime())
      ? format(parsedSelectedDate, 'dd MMM yyyy')
      : t('DATE_PICK');

  const allTabCount = dateScopedBase.length;
  const pendingCount = dateScopedBase.filter((r) => r.status === 'PENDING_APPROVAL').length;
  const flaggedCount = dateScopedBase.filter((r) => r.status === 'DISCREPANCY_FLAGGED').length;
  const dateModeLabel =
    dateMode === 'all'
      ? t('DATE_ALL')
      : dateMode === 'today'
        ? t('DATE_TODAY')
        : dateMode === 'yesterday'
          ? t('DATE_YESTERDAY')
          : formattedCustomDate;

  return (
    <div className="space-y-6 pb-10">
      {isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-xs text-danger-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMessage || t('LOAD_ERROR')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-danger bg-card px-3 py-1.5 text-xs font-semibold text-danger-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      {isLoading && records.length === 0 && (
        <div role="status" aria-label={t('TITLE')} className="h-24 w-full rounded-xl border border-border bg-card motion-safe:animate-pulse" />
      )}

      <AdminAccountsDailySettlementHeader
        dateMode={dateMode}
        setDateMode={setDateMode}
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        todayStr={todayStr}
        yesterdayStr={yesterdayStr}
        dateModeLabel={dateModeLabel}
        filteredCount={allTabCount}
      />

      <AdminAccountsDailySettlementKpis
        records={dateScopedBase}
        kpis={dateMode === 'all' && !searchQuery.trim() ? kpis : null}
        activeTab={tabFilter}
        onSelectTab={setTabFilter}
      />

      <AdminAccountsDailySettlementToolbar
        tabFilter={tabFilter}
        setTabFilter={setTabFilter}
        allTabCount={allTabCount}
        pendingCount={pendingCount}
        flaggedCount={flaggedCount}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        hasActiveFilters={branchFilter !== 'ALL' || tabFilter !== 'ALL' || Boolean(searchQuery.trim()) || dateMode !== 'all'}
        onResetFilters={handleResetFilters}
        onExportCsv={() => exportDailySettlementsCsv(dateFilteredRecords)}
        onExportExcel={() => exportDailySettlementsExcel(dateFilteredRecords)}
        onPrintSummary={() =>
          printDailySettlementSummary(
            dateFilteredRecords,
            selectedBranch ? selectedBranch.name : t('FILTERS.ALL_BRANCHES'),
            dateModeLabel,
          )
        }
      />

      <AdminAccountsDailySettlementTable
        records={dateFilteredRecords}
        onApprove={(record) => setApprovingRecord(record)}
        onFlag={(record) => setFlaggingRecord(record)}
        onResetFilters={handleResetFilters}
      />

      <AdminAccountsDailySettlementApprovalModal
        record={approvingRecord}
        isOpen={approvingRecord !== null}
        isSubmitting={isSubmitting}
        onClose={() => setApprovingRecord(null)}
        onConfirm={handleApprove}
      />

      <AdminAccountsDailySettlementDiscrepancyModal
        record={flaggingRecord}
        isOpen={flaggingRecord !== null}
        isSubmitting={isSubmitting}
        onClose={() => setFlaggingRecord(null)}
        onConfirm={handleFlagDiscrepancy}
      />
    </div>
  );
}

export default AdminAccountsDailySettlementPage;
