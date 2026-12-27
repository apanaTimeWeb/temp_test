'use client';
// RESPONSIBILITY: Main container for Admin Finance Auto-Suspend & Defaulters management.

import { ADMIN_FINANCE_AUTO_SUSPEND_ROUTES } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/config/admin_finance_auto_suspend.url_config';
import { AdminFinanceAutoSuspendConfirmModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendConfirmModal';
import { AdminFinanceAutoSuspendKioskModal } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendKioskModal';
import { AdminFinanceAutoSuspendKpiGrid } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendKpiGrid';
import { AdminFinanceAutoSuspendTable } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendTable';
import { AdminFinanceAutoSuspendToolbar } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/components/AdminFinanceAutoSuspendToolbar';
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
import { resolveAdminFinanceAutoSuspendErrorMessage } from '@/app/frontend_admin/admin_finance/finance_auto_suspend/utils/resolveAdminFinanceAutoSuspendErrorMessage';
import { useAdminBranch } from '@/app/frontend_admin/lib/adminBranchContext';
import { AlertCircle, Armchair, Download, Printer, QrCode, RefreshCw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from '@/lib/toast';

export function AdminFinanceAutoSuspendPage() {
  const t = useTranslations('ADMIN_FINANCE_AUTO_SUSPEND');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedBranch, selectedBranchId, isAllBranches } = useAdminBranch();
  const hasExplicitBranch = !isAllBranches && Boolean(selectedBranchId && selectedBranchId.toUpperCase() !== 'ALL');

  const {
    config,
    suspended,
    remindedStudents,
    lastRestoredStudent,
    dismissLastRestored,
    isLoading,
    isError,
    error,
    isMutating,
    refetch,
    handleRestoreStudent,
    handleToggleGraceDays,
    handleToggleEnabled,
    handleToggleReleaseSeat,
    handleSavePolicyThresholds,
    handleRunAutoSuspend,
    handleWhatsAppSentSuccess,
  } = useAdminFinanceAutoSuspendData(selectedBranchId, selectedBranch?.name, undefined);

  const [selectedWhatsAppStudent, setSelectedWhatsAppStudent] = useState<AdminFinanceAutoSuspendSuspendedStudent | null>(null);
  const [confirmState, setConfirmState] = useState<{ type: 'run' } | { type: 'restore'; student: AdminFinanceAutoSuspendSuspendedStudent } | null>(null);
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
  const prevBranchRef = useRef<string | undefined>(selectedBranchId);
  const searchSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (searchSyncTimerRef.current) clearTimeout(searchSyncTimerRef.current);
  }, []);

  useEffect(() => {
    if (prevBranchRef.current !== selectedBranchId) {
      prevBranchRef.current = selectedBranchId;
      setPage(0);
    }
  }, [selectedBranchId]);

  const syncUrlParams = useCallback(
    (next: { q?: string; shift?: string; overdue?: string; page?: number }) => {
      if (!pathname || !router?.replace) return;
      const params = new URLSearchParams(searchParams?.toString() ?? '');
      const qVal = next.q !== undefined ? next.q : searchQuery;
      const shiftVal = next.shift !== undefined ? next.shift : shiftFilter;
      const overdueVal = next.overdue !== undefined ? next.overdue : overdueFilter;
      const pageVal = next.page !== undefined ? next.page : page;
      if (qVal.trim()) params.set('q', qVal); else params.delete('q');
      if (shiftVal !== 'all') params.set('shift', shiftVal); else params.delete('shift');
      if (overdueVal !== 'all') params.set('overdue', overdueVal); else params.delete('overdue');
      if (pageVal > 0) params.set('page', String(pageVal)); else params.delete('page');
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, searchQuery, shiftFilter, overdueFilter, page],
  );

  const shiftLabels: Record<string, string> = useMemo(
    () => ({ Morning: t('SHIFT_MORNING'), Afternoon: t('SHIFT_AFTERNOON'), Evening: t('SHIFT_EVENING'), Night: t('SHIFT_NIGHT'), 'Full Day': t('SHIFT_FULL_DAY') }),
    [t],
  );
  const shiftOptions = useMemo(() => {
    const base = new Set(['Morning', 'Afternoon', 'Evening', 'Night', 'Full Day']);
    for (const s of suspended) if (s.shift && s.shift !== '—') base.add(s.shift);
    if (shiftFilter !== 'all' && shiftFilter.trim()) base.add(shiftFilter);
    return Array.from(base);
  }, [suspended, shiftFilter]);

  const { filtered, sortedRows } = useMemo(
    () => filterAndSortSuspendedStudents(suspended, { searchQuery, shiftFilter, overdueFilter, isAllBranches, selectedBranch, sortField, sortDirection }),
    [suspended, searchQuery, shiftFilter, overdueFilter, isAllBranches, selectedBranch, sortField, sortDirection],
  );

  const hasActiveFilters = Boolean(searchQuery.trim() !== '' || shiftFilter !== 'all' || overdueFilter !== 'all');
  const resetFilters = () => {
    setSearchQuery(''); setShiftFilter('all'); setOverdueFilter('all'); setPage(0);
    syncUrlParams({ q: '', shift: 'all', overdue: 'all', page: 0 });
  };

  const toggleSort = (field: SuspendSortField) => {
    setPage(0);
    syncUrlParams({ page: 0 });
    if (sortField === field) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    else { setSortField(field); setSortDirection('asc'); }
  };

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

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
          <button type="button" data-testid="open-gate-kiosk-simulator-btn" aria-label={t('TEST_GATE_KIOSK')} onClick={() => { setKioskInitialStudent(suspended[0] || null); setIsKioskModalOpen(true); }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-primary hover:bg-primary-hover text-on-primary shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer flex-1 sm:flex-initial" title={t('TEST_GATE_KIOSK')}>
            <QrCode size={14} aria-hidden="true" /><span>{t('TEST_GATE_KIOSK')}</span>
          </button>
          <button type="button" aria-label={t('EXPORT_CSV')} disabled={sortedRows.length === 0} onClick={() => { if (!sortedRows.length) return; exportAutoSuspendCsv(sortedRows); toast.success(t('CSV_EXPORT_SUCCESS'), { id: 'admin-auto-suspend-csv' }); }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-colors flex-1 sm:flex-initial" title={t('EXPORT_CSV')}>
            <Download size={14} className="text-text-secondary" aria-hidden="true" /><span>{t('EXPORT_CSV')}</span>
          </button>
          <button type="button" aria-label={t('PRINT_REPORT')} onClick={() => { if (typeof window !== 'undefined') window.print(); toast.success(t('PRINT_SUCCESS'), { id: 'admin-auto-suspend-print' }); }} className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-card hover:bg-surface-hover hover:border-border-focus text-text-secondary hover:text-text-primary border border-border shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer motion-safe:transition-colors flex-1 sm:flex-initial" title={t('PRINT_REPORT')}>
            <Printer size={14} className="text-text-secondary" aria-hidden="true" /><span>{t('PRINT_REPORT')}</span>
          </button>
        </div>
      </div>

      {lastRestoredStudent ? (
        <div role="status" data-testid="admin-auto-suspend-reallot-banner" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-info bg-info-bg px-4 py-3 text-sm text-info-text">
          <div className="flex items-start gap-2.5 min-w-0">
            <Armchair size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-bold">{t('POST_RESTORE_SEAT_PROMPT_TITLE')}</p>
              <p className="text-xs">{t('POST_RESTORE_SEAT_PROMPT_DESC', { name: lastRestoredStudent.studentName, smartId: lastRestoredStudent.smartId })}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link href={ADMIN_FINANCE_AUTO_SUSPEND_ROUTES.SEATS_MATRIX} data-testid="admin-auto-suspend-reallot-cta" className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-info bg-card px-3.5 py-2 text-xs font-bold text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors">
              <Armchair size={14} aria-hidden="true" /><span>{t('POST_RESTORE_SEAT_CTA')}</span>
            </Link>
            <button type="button" onClick={dismissLastRestored} aria-label={t('DISMISS_BANNER')} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-info bg-card text-info-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer">
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {isError ? (
        <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text">
          <div className="flex items-center gap-2.5">
            <AlertCircle size={18} className="shrink-0" aria-hidden="true" />
            <span>
              {resolveAdminFinanceAutoSuspendErrorMessage(error, {
                network: t('ERROR_NETWORK'),
                timeout: t('ERROR_TIMEOUT'),
                generic: t('LOAD_FAILED'),
              })}
            </span>
          </div>
          <button type="button" onClick={() => void refetch()} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-danger bg-card px-3.5 py-2 text-xs font-bold text-danger-text hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0">
            <RefreshCw size={14} aria-hidden="true" /><span>{t('RETRY_BUTTON')}</span>
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div role="status" aria-busy="true" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <span className="sr-only">{t('LOADING_LABEL')}</span>
          {['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'].map((slot) => <div key={slot} className="min-h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />)}
        </div>
      ) : (
        <AdminFinanceAutoSuspendKpiGrid config={config} />
      )}

      <AdminFinanceAutoSuspendToolbar
        enabled={config.enabled ?? true}
        releaseSeatOnSuspend={config.releaseSeatOnSuspend ?? false}
        daysBeforeSuspend={config.daysBeforeSuspend}
        maxConsecutiveAbsentDays={config.maxConsecutiveAbsentDays ?? 14}
        isMutating={isMutating}
        filteredCount={filtered.length}
        searchQuery={searchQuery}
        shiftFilter={shiftFilter}
        shiftOptions={shiftOptions}
        overdueFilter={overdueFilter}
        hasActiveFilters={hasActiveFilters}
        onToggleGraceDays={handleToggleGraceDays}
        onToggleEnabled={handleToggleEnabled}
        onToggleReleaseSeat={handleToggleReleaseSeat}
        onSavePolicyThresholds={handleSavePolicyThresholds}
        onRunAutoSuspend={() => {
          if (!hasExplicitBranch) { toast.error(t('SELECT_BRANCH_TO_RUN'), { id: 'admin-auto-suspend-run-error' }); return; }
          setConfirmState({ type: 'run' });
        }}
        onSearchChange={(nextQ) => {
          setSearchQuery(nextQ);
          setPage(0);
          if (searchSyncTimerRef.current) clearTimeout(searchSyncTimerRef.current);
          searchSyncTimerRef.current = setTimeout(() => syncUrlParams({ q: nextQ, page: 0 }), 300);
        }}
        onShiftFilterChange={(nextShift) => { setShiftFilter(nextShift); setPage(0); syncUrlParams({ shift: nextShift, page: 0 }); }}
        onOverdueFilterChange={(nextOverdue) => { setOverdueFilter(nextOverdue); setPage(0); syncUrlParams({ overdue: nextOverdue, page: 0 }); }}
        onResetFilters={resetFilters}
      >
        <AdminFinanceAutoSuspendTable
          filtered={filtered}
          paginated={paginated}
          totalRows={totalRows}
          startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1}
          endItem={Math.min((effectivePage + 1) * pageSize, totalRows)}
          pageSize={pageSize}
          effectivePage={effectivePage}
          pageCount={pageCount}
          sortField={sortField}
          sortDirection={sortDirection}
          onToggleSort={toggleSort}
          onPageChange={(nextPage) => { setPage(nextPage); syncUrlParams({ page: nextPage }); }}
          onPageSizeChange={(newSize) => { setPageSize(newSize); setPage(0); syncUrlParams({ page: 0 }); }}
          onPrevPage={() => { const nextPage = Math.max(0, effectivePage - 1); setPage(nextPage); syncUrlParams({ page: nextPage }); }}
          onNextPage={() => { const nextPage = Math.min(pageCount - 1, effectivePage + 1); setPage(nextPage); syncUrlParams({ page: nextPage }); }}
          onSendReminder={setSelectedWhatsAppStudent}
          onRestoreStudent={(student) => setConfirmState({ type: 'restore', student })}
          onTestKioskScan={(student) => { setKioskInitialStudent(student); setIsKioskModalOpen(true); }}
          isMutating={isMutating}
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
            whatsapp: t('ACTION_WHATSAPP'),
            restore: t('ACTION_RESTORE'),
            sentPrefix: t('SENT_PREFIX'),
            emptySubtitle: t('EMPTY_SUBTITLE'),
            mobileCardsAria: t('MOBILE_CARDS_ARIA'),
            formatDaysDue: (days) => t('DAYS_DUE_BADGE', { days }),
            formatSeatPrefix: (seat) => t('SEAT_PREFIX', { seat }),
            formatGateTest: (name) => t('ACTION_GATE_TEST', { name }),
          }}
        />
      </AdminFinanceAutoSuspendToolbar>

      <AdminFinanceAutoSuspendWhatsAppModal isOpen={Boolean(selectedWhatsAppStudent)} student={selectedWhatsAppStudent} onClose={() => setSelectedWhatsAppStudent(null)} onSentSuccess={handleWhatsAppSentSuccess} />
      <AdminFinanceAutoSuspendKioskModal isOpen={isKioskModalOpen} onClose={() => setIsKioskModalOpen(false)} suspendedStudents={suspended} initialStudent={kioskInitialStudent} />
      <AdminFinanceAutoSuspendConfirmModal isOpen={Boolean(confirmState)} variant={confirmState?.type === 'run' ? 'run' : 'restore'} title={confirmState?.type === 'run' ? t('CONFIRM_RUN_TITLE') : t('CONFIRM_RESTORE_TITLE')} description={confirmState?.type === 'run' ? t('CONFIRM_RUN_DESC', { branch: selectedBranch?.name ?? selectedBranchId ?? '' }) : t('CONFIRM_RESTORE_DESC', { name: confirmState?.student.studentName ?? '', smartId: confirmState?.student.smartId ?? '' })} confirmLabel={confirmState?.type === 'run' ? t('CONFIRM_RUN_BTN') : t('CONFIRM_RESTORE_BTN')} cancelLabel={t('CANCEL')} isBusy={isMutating} onCancel={() => setConfirmState(null)} onConfirm={() => { const p = confirmState; setConfirmState(null); if (!p) return; if (p.type === 'run') handleRunAutoSuspend(); else handleRestoreStudent(p.student); }} />
    </div>
  );
}
