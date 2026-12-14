'use client';
// RESPONSIBILITY: Main container for Admin Finance Auto-Suspend & Defaulters management.

import { AdminFinanceAutoSuspendKioskModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendKioskModal';
import { AdminFinanceAutoSuspendKpiGrid } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendKpiGrid';
import { AdminFinanceAutoSuspendTable } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendTable';
import { AdminFinanceAutoSuspendWhatsAppModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendWhatsAppModal';
import { useAdminFinanceAutoSuspendData } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/hooks/useAdminFinanceAutoSuspendData';
import type {
  AdminFinanceAutoSuspendSuspendedStudent,
  SuspendSortField,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/types/AdminFinanceAutoSuspendTypes';
import {
  exportAutoSuspendCsv,
  filterAndSortSuspendedStudents,
} from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/adminFinanceAutoSuspendExport';
import { useAdminBranch } from '@/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider';
import { AlertCircle, Ban, Download, Printer, QrCode, RefreshCw, RotateCcw, Search, ShieldAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';

export function AdminFinanceAutoSuspendPage() {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches, branches } = useAdminBranch();
  const fallbackBranchId = branches && branches.length > 0 ? branches[0]?.id : undefined;

  const {
    config,
    suspended,
    remindedStudents,
    isLoading,
    isError,
    isMutating,
    refetch,
    handleRestoreStudent,
    handleToggleGraceDays,
    handleRunAutoSuspend,
    handleWhatsAppSentSuccess,
  } = useAdminFinanceAutoSuspendData(selectedBranchId, selectedBranch?.name, fallbackBranchId);

  const [selectedWhatsAppStudent, setSelectedWhatsAppStudent] = useState<AdminFinanceAutoSuspendSuspendedStudent | null>(null);
  const [isKioskModalOpen, setIsKioskModalOpen] = useState(false);
  const [kioskInitialStudent, setKioskInitialStudent] = useState<AdminFinanceAutoSuspendSuspendedStudent | null>(null);

  const [searchQuery, setSearchQuery] = useState(() => searchParams?.get('q') ?? '');
  const [shiftFilter, setShiftFilter] = useState(() => searchParams?.get('shift') ?? 'all');
  const [overdueFilter, setOverdueFilter] = useState(() => searchParams?.get('overdue') ?? 'all');
  const [sortField, setSortField] = useState<SuspendSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(() => {
    const rawPage = Number(searchParams?.get('page') ?? '0');
    return Number.isFinite(rawPage) && rawPage >= 0 ? Math.floor(rawPage) : 0;
  });
  const [pageSize, setPageSize] = useState(10);

  const syncUrlParams = useCallback(
    (next: { q?: string; shift?: string; overdue?: string; page?: number }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : searchQuery;
      const shiftVal = next.shift !== undefined ? next.shift : shiftFilter;
      const overdueVal = next.overdue !== undefined ? next.overdue : overdueFilter;
      const pageVal = next.page !== undefined ? next.page : page;

      if (qVal.trim()) params.set('q', qVal);
      else params.delete('q');
      if (shiftVal !== 'all') params.set('shift', shiftVal);
      else params.delete('shift');
      if (overdueVal !== 'all') params.set('overdue', overdueVal);
      else params.delete('overdue');
      if (pageVal > 0) params.set('page', String(pageVal));
      else params.delete('page');

      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, searchQuery, shiftFilter, overdueFilter, page],
  );

  const shiftLabels: Record<string, string> = useMemo(
    () => ({
      Morning: t('SHIFT_MORNING'),
      Afternoon: t('SHIFT_AFTERNOON'),
      Evening: t('SHIFT_EVENING'),
      Night: t('SHIFT_NIGHT'),
      'Full Day': t('SHIFT_FULL_DAY'),
    }),
    [t],
  );

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
    toast.success(t('PRINT_SUCCESS'), { id: 'admin-auto-suspend-print' });
  };

  const { filtered, sortedRows } = useMemo(
    () => filterAndSortSuspendedStudents(suspended, { searchQuery, shiftFilter, overdueFilter, isAllBranches, selectedBranch, sortField, sortDirection }),
    [suspended, searchQuery, shiftFilter, overdueFilter, isAllBranches, selectedBranch, sortField, sortDirection],
  );

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || shiftFilter !== 'all' || overdueFilter !== 'all');
  const resetFilters = () => {
    setSearchQuery('');
    setShiftFilter('all');
    setOverdueFilter('all');
    setPage(0);
    syncUrlParams({ q: '', shift: 'all', overdue: 'all', page: 0 });
  };

  const toggleSort = (field: SuspendSortField) => {
    setPage(0);
    syncUrlParams({ page: 0 });
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-text-primary">{t('TITLE')}</h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
              <span className="w-2 h-2 rounded-full bg-danger-text motion-safe:animate-pulse" />
              {t('ACTIVE_POLICY_BADGE')}
            </span>
          </div>
          <p className="text-sm text-text-secondary mt-1">{t('SUBTITLE')}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <button
            type="button"
            data-testid="open-gate-kiosk-simulator-btn"
            onClick={() => {
              setKioskInitialStudent(suspended[0] || null);
              setIsKioskModalOpen(true);
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-card motion-safe:transition-colors cursor-pointer flex-1 sm:flex-initial"
            title={t('TEST_GATE_KIOSK')}
          >
            <QrCode size={14} aria-hidden="true" />
            <span>{t('TEST_GATE_KIOSK')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportAutoSuspendCsv(sortedRows);
              toast.success(t('CSV_EXPORT_SUCCESS'), { id: 'admin-auto-suspend-csv' });
            }}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial"
            title={t('EXPORT_CSV')}
          >
            <Download size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{t('EXPORT_CSV')}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial"
            title={t('PRINT_REPORT')}
          >
            <Printer size={14} className="text-text-secondary" aria-hidden="true" />
            <span>{t('PRINT_REPORT')}</span>
          </button>
        </div>
      </div>

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>{t('LOAD_FAILED')}</span>
          </div>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <span className="sr-only">{t('LOADING_LABEL')}</span>
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => (
            <div key={slot} className="min-h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
      ) : (
        <AdminFinanceAutoSuspendKpiGrid config={config} />
      )}

      <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-primary-subtle text-primary border border-border-focus shrink-0">
            <ShieldAlert size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-text-primary">{t('POLICY_CONFIGURATION')}</h3>
            </div>
            <p className="text-xs text-text-secondary mt-1 leading-relaxed">
              {t('POLICY_SUMMARY', { days: config.daysBeforeSuspend })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <span className="text-xs font-semibold text-text-secondary">
            {t('GRACE_PERIOD')}: <strong className="text-text-primary font-bold">{t('DAYS_UNIT', { days: config.daysBeforeSuspend })}</strong>
          </span>
          <button
            type="button"
            disabled={isMutating}
            onClick={handleToggleGraceDays}
            className="inline-flex min-h-11 items-center rounded-xl border border-border-focus bg-primary-subtle px-3 py-1.5 text-xs font-semibold text-primary hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {t('TOGGLE_GRACE', { days: config.daysBeforeSuspend === 7 ? 3 : 7 })}
          </button>
          <button
            type="button"
            disabled={isMutating}
            onClick={handleRunAutoSuspend}
            className="inline-flex min-h-11 items-center rounded-xl bg-danger px-3 py-1.5 text-xs font-semibold text-on-danger hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            {t('RUN_AUTO_SUSPEND')}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Ban size={18} className="text-danger-text" aria-hidden="true" />
              <h2 className="text-xl font-bold text-text-primary tracking-tight">{t('TITLE')}</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-danger">
                <span className="w-1.5 h-1.5 rounded-full bg-danger-text" />
                {t('STUDENTS_UNIT', { count: filtered.length })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" aria-hidden="true" />
            <input
              maxLength={100}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const nextQ = e.target.value;
                setSearchQuery(nextQ);
                setPage(0);
                syncUrlParams({ q: nextQ, page: 0 });
              }}
              placeholder={t('SEARCH_PLACEHOLDER')}
              className="w-full min-h-11 pl-9 pr-10 py-2 text-xs rounded-xl border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label={t('RESET_FILTERS')}
                onClick={() => {
                  setSearchQuery('');
                  setPage(0);
                  syncUrlParams({ q: '', page: 0 });
                }}
                className="inline-flex min-h-11 min-w-11 items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 text-text-secondary hover:text-text-primary cursor-pointer"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <select
            aria-label={t('COL_SEAT_SHIFT')}
            value={shiftFilter}
            onChange={(e) => {
              const nextShift = e.target.value;
              setShiftFilter(nextShift);
              setPage(0);
              syncUrlParams({ shift: nextShift, page: 0 });
            }}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="all">{t('ALL_SHIFTS')}</option>
            <option value="Morning">{t('SHIFT_MORNING')}</option>
            <option value="Afternoon">{t('SHIFT_AFTERNOON')}</option>
            <option value="Evening">{t('SHIFT_EVENING')}</option>
            <option value="Night">{t('SHIFT_NIGHT')}</option>
            <option value="Full Day">{t('SHIFT_FULL_DAY')}</option>
          </select>

          <select
            aria-label={t('COL_DAYS_OVERDUE')}
            value={overdueFilter}
            onChange={(e) => {
              const nextOverdue = e.target.value;
              setOverdueFilter(nextOverdue);
              setPage(0);
              syncUrlParams({ overdue: nextOverdue, page: 0 });
            }}
            className="min-h-11 px-3 py-2 rounded-xl text-xs border border-border bg-input text-text-primary focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="all">{t('ALL_OVERDUE')}</option>
            <option value="7">{t('OVERDUE_7_DAYS')}</option>
            <option value="14">{t('OVERDUE_14_DAYS')}</option>
            <option value="21">{t('OVERDUE_21_DAYS')}</option>
          </select>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-danger-text bg-danger-bg border border-danger cursor-pointer motion-safe:transition-opacity hover:opacity-90"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>{t('RESET_FILTERS')}</span>
            </button>
          ) : null}
        </div>

        <AdminFinanceAutoSuspendTable
          filtered={filtered}
          paginated={paginated}
          totalRows={totalRows}
          startItem={startItem}
          endItem={endItem}
          pageSize={pageSize}
          effectivePage={effectivePage}
          pageCount={pageCount}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          onPageSizeChange={(newSize) => {
            setPageSize(newSize);
            setPage(0);
            syncUrlParams({ page: 0 });
          }}
          onPrevPage={() => {
            const nextPage = Math.max(0, effectivePage - 1);
            setPage(nextPage);
            syncUrlParams({ page: nextPage });
          }}
          onNextPage={() => {
            const nextPage = Math.min(pageCount - 1, effectivePage + 1);
            setPage(nextPage);
            syncUrlParams({ page: nextPage });
          }}
          onSendReminder={setSelectedWhatsAppStudent}
          onRestoreStudent={handleRestoreStudent}
          onTestKioskScan={(student) => {
            setKioskInitialStudent(student);
            setIsKioskModalOpen(true);
          }}
          remindedStudents={remindedStudents}
          shiftLabels={shiftLabels}
          labels={{
            student: t('COL_STUDENT'),
            seat: t('COL_SEAT_SHIFT'),
            shift: t('COL_SEAT_SHIFT'),
            branch: t('COL_BRANCH'),
            dues: t('COL_DUES'),
            daysOverdue: t('COL_DAYS_OVERDUE'),
            suspendedSince: t('COL_SUSPENDED_SINCE'),
            actions: t('COL_ACTIONS'),
            noStudents: t('NO_STUDENTS_FOUND'),
          }}
        />
      </div>

      <AdminFinanceAutoSuspendWhatsAppModal
        isOpen={Boolean(selectedWhatsAppStudent)}
        student={selectedWhatsAppStudent}
        onClose={() => setSelectedWhatsAppStudent(null)}
        onSentSuccess={handleWhatsAppSentSuccess}
      />
      <AdminFinanceAutoSuspendKioskModal
        isOpen={isKioskModalOpen}
        onClose={() => setIsKioskModalOpen(false)}
        suspendedStudents={suspended}
        initialStudent={kioskInitialStudent}
      />
    </div>
  );
}
