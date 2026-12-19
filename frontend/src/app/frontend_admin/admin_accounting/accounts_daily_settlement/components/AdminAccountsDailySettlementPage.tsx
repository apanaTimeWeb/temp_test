// components/AdminAccountsDailySettlementPage.tsx
'use client';

import AdminAccountsDailySettlementApprovalModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementApprovalModal';
import AdminAccountsDailySettlementDiscrepancyModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementDiscrepancyModal';
import { AdminAccountsDailySettlementHeader } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementHeader';
import AdminAccountsDailySettlementKpis from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementKpis';
import AdminAccountsDailySettlementTable from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementTable';
import { useAdminAccountsDailySettlementMutations } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementMutations';
import { useAdminAccountsDailySettlementState } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementState';
import {
  exportDailySettlementsCsv,
  exportDailySettlementsExcel,
  printDailySettlementSummary,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementExports';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { format, subDays } from 'date-fns';
import { AlertTriangle, Download, FileSpreadsheet, Printer, RefreshCw, RotateCcw, Search } from 'lucide-react';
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
          selectedBranch.name.toLowerCase().includes(b.name.toLowerCase())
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

  const dateFilteredRecords = filteredRecords.filter((r) => {
    if (dateMode === 'all' || !r.date) return true;
    const target = dateMode === 'today' ? todayStr : dateMode === 'yesterday' ? yesterdayStr : selectedDate;
    return r.date === target;
  });

  const parsedSelectedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : null;
  const formattedCustomDate =
    parsedSelectedDate && !Number.isNaN(parsedSelectedDate.getTime())
      ? format(parsedSelectedDate, 'dd MMM yyyy')
      : t('DATE_PICK');

  const pendingCount = dateFilteredRecords.filter((r) => r.status === 'PENDING_APPROVAL').length;
  const flaggedCount = dateFilteredRecords.filter((r) => r.status === 'DISCREPANCY_FLAGGED').length;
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
        filteredCount={dateFilteredRecords.length}
      />

      <AdminAccountsDailySettlementKpis records={dateFilteredRecords} />

      <div className="space-y-3">
        <div role="tablist" aria-label={t('TITLE')} className="flex border-b border-border overflow-x-auto gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'ALL'}
            onClick={() => setTabFilter('ALL')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'ALL' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.ALL')} ({dateFilteredRecords.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'PENDING_APPROVAL'}
            onClick={() => setTabFilter('PENDING_APPROVAL')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'PENDING_APPROVAL' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.PENDING')}
            {pendingCount > 0 && (
              <span className="ml-1.5 rounded-full bg-warning-bg px-2 py-0.5 text-xs font-bold text-warning-text">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'APPROVED'}
            onClick={() => setTabFilter('APPROVED')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'APPROVED' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.APPROVED')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tabFilter === 'DISCREPANCY_FLAGGED'}
            onClick={() => setTabFilter('DISCREPANCY_FLAGGED')}
            className={`min-h-11 whitespace-nowrap pb-2.5 px-3 text-xs sm:text-sm font-medium border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors ${
              tabFilter === 'DISCREPANCY_FLAGGED' ? 'border-primary text-primary-text font-semibold' : 'border-transparent text-text-secondary hover:text-text-primary'
            }`}
          >
            {t('TABS.FLAGGED')}
            {flaggedCount > 0 && (
              <span className="ml-1.5 rounded-full bg-danger-bg px-2 py-0.5 text-xs font-bold text-danger-text">
                {flaggedCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary pointer-events-none" aria-hidden="true" />
              <input
                maxLength={100}
                type="text"
                aria-label={t('FILTERS.SEARCH_PLACEHOLDER')}
                placeholder={t('FILTERS.SEARCH_PLACEHOLDER')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border-input bg-input pl-9 pr-3 py-1.5 text-xs sm:text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {(branchFilter !== 'ALL' || tabFilter !== 'ALL' || searchQuery.trim() || dateMode !== 'all') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex min-h-11 items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('FILTERS.CLEAR_FILTERS')}</span>
              </button>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pl-2 border-l border-border">
              <button
                type="button"
                onClick={() => exportDailySettlementsCsv(dateFilteredRecords)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
                title={t('EXPORT_CSV_TITLE')}
              >
                <Download size={13} className="text-success-text" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <button
                type="button"
                onClick={() => exportDailySettlementsExcel(dateFilteredRecords)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
                title={t('EXPORT_EXCEL_TITLE')}
              >
                <FileSpreadsheet size={13} className="text-success-text" aria-hidden="true" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  printDailySettlementSummary(
                    dateFilteredRecords,
                    selectedBranch ? selectedBranch.name : t('FILTERS.ALL_BRANCHES'),
                    dateModeLabel
                  )
                }
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors shadow-card"
                title={t('PRINT_SUMMARY')}
              >
                  <Printer size={13} className="text-info-text" aria-hidden="true" />
                  <span>{t('PRINT_SUMMARY')}</span>
                </button>
            </div>
          </div>
        </div>
      </div>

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
