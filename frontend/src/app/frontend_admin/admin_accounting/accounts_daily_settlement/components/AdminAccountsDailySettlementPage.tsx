// RESPONSIBILITY: Orchestrates daily settlement header, interactive KPIs, toolbar, table, and approval/discrepancy modals.
'use client';

import AdminAccountsDailySettlementApprovalModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementApprovalModal';
import AdminAccountsDailySettlementDetailDrawer from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementDetailDrawer';
import AdminAccountsDailySettlementDiscrepancyModal from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementDiscrepancyModal';
import { AdminAccountsDailySettlementHeader } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementHeader';
import AdminAccountsDailySettlementKpis from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementKpis';
import { AdminAccountsDailySettlementRecordModal } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementRecordModal';
import AdminAccountsDailySettlementTable from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementTable';
import AdminAccountsDailySettlementToolbar from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/components/AdminAccountsDailySettlementToolbar';
import { useAdminAccountsDailySettlementMutations } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementMutations';
import { useAdminAccountsDailySettlementState } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/hooks/useAdminAccountsDailySettlementState';
import {
  exportDailySettlementsCsv,
  exportDailySettlementsExcel,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementCsvExcel';
import { printDailySettlementSummary } from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/adminAccountsDailySettlementPrintSummary';
import {
  adminAccountsDailySettlementFormatDate,
  subtractIsoCalendarDays,
} from '@/app/frontend_admin/admin_accounting/accounts_daily_settlement/utils/AdminAccountsDailySettlementFormatters';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { format } from 'date-fns';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';

export function AdminAccountsDailySettlementPage() {
  const t = useTranslations('ADMIN_ACCOUNTS_DAILY_SETTLEMENT');
  const locale = useLocale();

  const fallbackTodayStr = format(new Date(), 'yyyy-MM-dd');
  const [serverTodayRef, setServerTodayRef] = useState<string | null>(null);
  const todayStr = serverTodayRef ?? fallbackTodayStr;
  const yesterdayStr = subtractIsoCalendarDays(todayStr, 1);
  const [selectedDate, setSelectedDate] = useState<string>(fallbackTodayStr);
  const [dateMode, setDateMode] = useState<'all' | 'today' | 'yesterday' | 'custom'>('all');
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  const serverDateFilters = useMemo(() => {
    if (dateMode === 'all') return undefined;
    const target = dateMode === 'today' ? todayStr : dateMode === 'yesterday' ? yesterdayStr : selectedDate;
    return target && /^\d{4}-\d{2}-\d{2}$/.test(target) ? { startDate: target, endDate: target } : undefined;
  }, [dateMode, todayStr, yesterdayStr, selectedDate]);

  const {
    records,
    baseFilteredRecords,
    kpis,
    isKpisError,
    kpisErrorMessage,
    refetchKpis,
    serverBusinessDate,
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
    detailId,
    openDetail,
    closeDetail,
  } = useAdminAccountsDailySettlementState(undefined, serverDateFilters);

  useEffect(() => {
    if (serverBusinessDate && /^\d{4}-\d{2}-\d{2}$/.test(serverBusinessDate) && serverBusinessDate !== serverTodayRef) {
      setServerTodayRef(serverBusinessDate);
      if (dateMode !== 'custom') setSelectedDate(serverBusinessDate);
    }
  }, [serverBusinessDate, serverTodayRef, dateMode]);

  const { isSubmitting, handleCreate, handleApprove, handleFlagDiscrepancy } =
    useAdminAccountsDailySettlementMutations();

  const { selectedBranchId, selectedBranch, isAllBranches, branches } = useAdminBranch();

  useEffect(() => {
    if (isAllBranches || !selectedBranch) {
      setBranchFilter('ALL');
    } else {
      const sName = selectedBranch.name.trim().toLowerCase();
      const sId = selectedBranchId.trim().toLowerCase();
      const matched = availableBranches.find(
        (b) => b.id.trim().toLowerCase() === sId || (Boolean(sName) && b.name.trim().toLowerCase() === sName),
      );
      setBranchFilter(matched ? matched.id : selectedBranchId);
    }
  }, [isAllBranches, selectedBranchId, selectedBranch, availableBranches, setBranchFilter]);

  const handleResetFilters = () => {
    setTabFilter('ALL');
    setSearchQuery('');
    setDateMode('all');
    if (isAllBranches || !selectedBranch) {
      setBranchFilter('ALL');
    } else {
      const sName = selectedBranch.name.trim().toLowerCase();
      const sId = selectedBranchId.trim().toLowerCase();
      const matched = availableBranches.find((b) => b.id.trim().toLowerCase() === sId || (Boolean(sName) && b.name.trim().toLowerCase() === sName));
      setBranchFilter(matched ? matched.id : selectedBranchId);
    }
  };

  const matchesDateMode = (r: { date: string }) => {
    if (dateMode === 'all' || !r.date) return true;
    const target = dateMode === 'today' ? todayStr : dateMode === 'yesterday' ? yesterdayStr : selectedDate;
    return r.date === target;
  };
  const dateScopedBase = baseFilteredRecords.filter(matchesDateMode);
  const dateFilteredRecords = filteredRecords.filter(matchesDateMode);

  const formattedCustomDate = selectedDate
    ? adminAccountsDailySettlementFormatDate(selectedDate, locale)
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

      {isKpisError && !isError && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-warning bg-warning-bg px-4 py-3 text-xs text-warning-text"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{kpisErrorMessage || t('LOAD_ERROR')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetchKpis()}
            className="inline-flex min-h-11 items-center gap-1.5 self-start sm:self-auto rounded-lg border border-warning bg-card px-3 py-1.5 text-xs font-semibold text-warning-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('RETRY')}</span>
          </button>
        </div>
      )}

      {isLoading && records.length === 0 && (
        <div role="status" aria-busy="true" aria-label={t('TITLE')} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
            <div className="min-h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
            <div className="min-h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
            <div className="min-h-28 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
          </div>
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
            <div className="h-10 w-full rounded-lg bg-skeleton-base motion-safe:animate-pulse" />
          </div>
        </div>
      )}

      <AdminAccountsDailySettlementHeader dateMode={dateMode} setDateMode={setDateMode} selectedDate={selectedDate} setSelectedDate={setSelectedDate} todayStr={todayStr} yesterdayStr={yesterdayStr} dateModeLabel={dateModeLabel} filteredCount={allTabCount} onRecordSettlement={() => setIsRecordModalOpen(true)} />

      <AdminAccountsDailySettlementKpis
        records={dateScopedBase}
        kpis={kpis}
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
        onExportCsv={() => exportDailySettlementsCsv(dateFilteredRecords, {
          csvSuccess: (count) => typeof t.has === 'function' && t.has('EXPORT_CSV_SUCCESS') ? t('EXPORT_CSV_SUCCESS', { count }) : `Exported ${count} settlement records to CSV`,
        })}
        onExportExcel={() => exportDailySettlementsExcel(dateFilteredRecords, {
          excelSuccess: (count) => typeof t.has === 'function' && t.has('EXPORT_EXCEL_SUCCESS') ? t('EXPORT_EXCEL_SUCCESS', { count }) : `Exported ${count} settlement records to Excel (.xls)`,
          pendingAudit: typeof t.has === 'function' && t.has('PENDING_AUDIT') ? t('PENDING_AUDIT') : 'Pending Audit',
        })}
        onPrintSummary={() =>
          printDailySettlementSummary(
            dateFilteredRecords,
            selectedBranch ? selectedBranch.name : t('FILTERS.ALL_BRANCHES'),
            dateModeLabel,
            {
              locale,
              title: t('PRINT.SUMMARY_TITLE'),
              heading: t('PRINT.SUMMARY_HEADING'),
              scope: t('PRINT.SCOPE'),
              filter: t('PRINT.FILTER'),
              records: t('PRINT.RECORDS'),
              totalHandover: t('PRINT.TOTAL_HANDOVER'),
              handover: t('PRINT.HANDOVER'),
              netVariance: t('PRINT.NET_VARIANCE'),
              colDate: t('PRINT.COL_DATE'),
              colShift: t('PRINT.COL_SHIFT'),
              colBranch: t('PRINT.COL_BRANCH'),
              colManager: t('PRINT.COL_MANAGER'),
              colCurrency: t('PRINT.COL_CURRENCY'),
              colOpening: t('PRINT.COL_OPENING'),
              colCashIn: t('PRINT.COL_CASH_IN'),
              colUpiIn: t('PRINT.COL_UPI_IN'),
              colExpenses: t('PRINT.COL_EXPENSES'),
              colHandover: t('PRINT.COL_HANDOVER'),
              colVariance: t('PRINT.COL_VARIANCE'),
              colStatus: t('PRINT.COL_STATUS'),
              footer: t('PRINT.SUMMARY_FOOTER'),
              generatedOn: t('PRINT.GENERATED_ON'),
            },
          )
        }
      />

      <AdminAccountsDailySettlementTable
        records={dateFilteredRecords}
        onApprove={(record) => setApprovingRecord(record)}
        onFlag={(record) => setFlaggingRecord(record)}
        onViewDetail={(record) => openDetail(record.id)}
        onResetFilters={handleResetFilters}
      />

      <AdminAccountsDailySettlementDetailDrawer
        detailId={detailId}
        fallbackRecord={detailId ? (records.find((r) => r.id === detailId) ?? null) : null}
        onClose={closeDetail}
        onApprove={(record) => setApprovingRecord(record)}
        onFlag={(record) => setFlaggingRecord(record)}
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

      <AdminAccountsDailySettlementRecordModal isOpen={isRecordModalOpen} isSubmitting={isSubmitting} defaultBranchId={selectedBranchId} defaultDate={todayStr} branches={branches && branches.length > 0 ? branches : availableBranches} onClose={() => setIsRecordModalOpen(false)} onConfirm={handleCreate} />
    </div>
  );
}

export default AdminAccountsDailySettlementPage;
