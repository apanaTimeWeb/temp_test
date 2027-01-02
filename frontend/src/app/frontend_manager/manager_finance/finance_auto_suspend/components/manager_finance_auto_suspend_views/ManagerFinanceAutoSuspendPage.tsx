'use client';

import ManagerFinanceAutoSuspendConfirmModal from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendConfirmModal';
import ManagerFinanceAutoSuspendKioskModal from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendKioskModal';
import ManagerFinanceAutoSuspendKpiGrid from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendKpiGrid';
import { ManagerFinanceAutoSuspendLoadingState } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/ManagerFinanceAutoSuspendLoadingState';
import ManagerFinanceAutoSuspendTable, {
  type SuspendSortField,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendTable';
import {
  ManagerFinanceAutoSuspendFilterBar,
  ManagerFinanceAutoSuspendHeader,
} from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendToolbar';
import ManagerFinanceAutoSuspendWhatsAppModal from '@/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendWhatsAppModal';
import { useManagerFinanceAutoSuspendData } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/hooks/useManagerFinanceAutoSuspendData';
import type { ManagerFinanceAutoSuspendRouteQueryProps } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendComponentTypes';
import type { ManagerFinanceAutoSuspendSuspendedStudent as SuspendedStudent } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/types/ManagerFinanceAutoSuspendTypes';
import { dispatchBulkSuspendedWhatsApp } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/utils/ManagerFinanceAutoSuspendCsvAndWhatsapp';
import { MANAGER_FINANCE_AUTO_SUSPEND_API } from '@/app/frontend_manager/manager_finance/finance_auto_suspend/config/manager_finance_auto_suspend.url_config';
import { useScopedShiftNames } from '@/lib/useScopedShiftNames';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { Ban, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerFinanceAutoSuspendPage(_routeQuery: ManagerFinanceAutoSuspendRouteQueryProps) {
  const tManagerUi = useTranslations('manager.manager_auto_suspend.ui');
  const { config, suspended, restoreStudent, suspendStudent, exportAutoSuspendCsvReport, isLoading, isRestoring, isSuspending, error, refetch } = useManagerFinanceAutoSuspendData();
  const [selectedWhatsAppStudent, setSelectedWhatsAppStudent] = useState<SuspendedStudent | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<{ mode: 'suspend' | 'reinstate'; student: SuspendedStudent } | null>(null);
  const [remindedStudents, setRemindedStudents] = useState<Record<string, string>>({});
  const [isKioskModalOpen, setIsKioskModalOpen] = useState(false);
  const [kioskInitialStudent, setKioskInitialStudent] = useState<SuspendedStudent | null>(null);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [shiftFilters, setShiftFilters] = useState<string[]>([]);
  const [overdueFilter, setOverdueFilter] = useState('all');
  const [sortField, setSortField] = useState<SuspendSortField | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('shift_morning'), Afternoon: tManagerUi('shift_afternoon'),
    Evening: tManagerUi('shift_evening'), Night: tManagerUi('shift_night'), 'Full Day': tManagerUi('shift_full_day'),
  };

  const apiShiftNames = useScopedShiftNames(MANAGER_FINANCE_AUTO_SUSPEND_API.SHIFTS, 'manager_auto_suspend', 'manager');
  const shiftOptions = useMemo(() => splitIndividualFilterTokens([...apiShiftNames, ...suspended.map((s) => s.shift)]).sort((a, b) => a.localeCompare(b)), [apiShiftNames, suspended]);
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const minDays = overdueFilter === 'all' ? 0 : Number(overdueFilter);
    const wantedShifts = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
    return suspended.filter((s) => {
      const rowTokens = splitIndividualFilterTokens([s.shift]).map((t) => t.toLowerCase());
      const matchShift = wantedShifts.size === 0 || rowTokens.some((tok) => wantedShifts.has(tok));
      const matchOverdue = s.daysOverdue >= minDays;
      const matchSearch = !q || s.studentName.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q) || s.seat.toLowerCase().includes(q) || s.shift.toLowerCase().includes(q);
      return matchShift && matchOverdue && matchSearch;
    });
  }, [suspended, searchQuery, shiftFilters, overdueFilter]);

  const sortedRows = useMemo(() => {
    if (!sortField) return filtered;
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      const cmp =
        typeof aVal === 'number' && typeof bVal === 'number'
          ? aVal - bVal
          : String(aVal ?? '').localeCompare(String(bVal ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return sortDirection === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortField, sortDirection]);

  const totalRows = sortedRows.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginated = sortedRows.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);

  const handleBulkWa = () => {
    if (filtered.length === 0) return;
    const result = dispatchBulkSuspendedWhatsApp(filtered, (s) => tManagerUi('wa_notice_body', { name: s.studentName, smartId: s.smartId, seat: s.seat, shift: shiftLabels[s.shift] ?? s.shift, days: s.daysOverdue }));
    if (!result.opened) {
      toast.error(
        (result.blockedCount ?? 0) > 0
          ? tManagerUi('toast_bulk_wa_blocked', { blocked: result.blockedCount ?? 0 })
          : tManagerUi('toast_wa_no_valid_phone'),
        { id: 'autosuspend-bulk-wa-error' },
      );
      return;
    }
    const blockedPart =
      (result.blockedCount ?? 0) > 0 ? tManagerUi('toast_bulk_wa_blocked_suffix', { blocked: result.blockedCount ?? 0 }) : '';
    const skippedPart =
      result.skippedNoPhone > 0 ? tManagerUi('toast_bulk_wa_skipped_suffix', { skipped: result.skippedNoPhone }) : '';
    toast.success(
      `${tManagerUi('toast_bulk_wa_summary', { opened: result.openedCount ?? 0, reachable: result.reachableCount ?? 0 })}${blockedPart}${skippedPart}.`,
      { id: 'autosuspend-bulk-wa-success' },
    );
  };
  if (isLoading && suspended.length === 0) return <ManagerFinanceAutoSuspendLoadingState />;

  return (
    <div
      className="fin-autosuspend-theme space-y-6"
      data-testid="manager-finance-auto-suspend-page"
      data-route-view={_routeQuery.view}
      data-route-id={_routeQuery.id}
    >
      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
          role="alert"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refetch()}
            className="min-h-11 px-4 py-1.5 rounded-lg border border-danger bg-card text-danger-text font-semibold text-xs hover:bg-danger hover:text-on-danger cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {tManagerUi('retry')}
          </button>
        </div>
      )}

      <ManagerFinanceAutoSuspendHeader
        title={tManagerUi('auto_suspend_policy')}
        subtitle={tManagerUi('manage_automatic_suspension_and_student_restoration')}
        onOpenKiosk={() => {
          setKioskInitialStudent(suspended[0] || null);
          setIsKioskModalOpen(true);
        }}
        onExportCsv={() => {
          void exportAutoSuspendCsvReport({
            search: searchQuery.trim() || undefined,
          }).then((ok) => {
            if (ok) toast.success(tManagerUi('toast_export_csv_success'), { id: 'autosuspend-export-csv-success' });
          });
        }}
        onPrint={() => {
          if (typeof window !== 'undefined') window.print();
          toast.success(tManagerUi('toast_print_success'), { id: 'autosuspend-print-success' });
        }}
      />

      <ManagerFinanceAutoSuspendKpiGrid
        config={config}
        hasError={Boolean(error)}
        labels={{
          daysBeforeSuspend: tManagerUi('days_before_suspend'),
          currentlySuspended: tManagerUi('currently_suspended'),
          autoRestoredMonth: tManagerUi('auto_restored_month'),
          manualRestores: tManagerUi('manual_restores'),
        }}
      />

      <div className="p-5 sm:p-6 rounded-2xl border border-border bg-card shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
            <ShieldAlert size={18} className="text-text-primary" aria-hidden="true" />
            <span>{tManagerUi('policy_configuration')}</span>
          </div>
          <button type="button" className="fin-badge fin-badge--neutral cursor-not-allowed opacity-60" disabled title={tManagerUi('managed_by_admin_policy_readonly')}>{tManagerUi('edit')}</button>
        </div>
        <p className="text-sm text-text-secondary leading-relaxed">
          {tManagerUi('students_are_automatically_suspended_after')}{' '}
          <strong className="text-text-primary font-bold">{config?.daysBeforeSuspend}</strong>{' '}
          {tManagerUi('days_of_non_payment_past_due_date')}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-highlight px-2.5 py-1 font-medium text-text-secondary">
            {tManagerUi('policy_rule_label')}:{' '}
            <strong className="text-text-primary">
              {tManagerUi(config?.ruleEnabled === false ? 'policy_status_disabled' : 'policy_status_enabled')}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-highlight px-2.5 py-1 font-medium text-text-secondary">
            {tManagerUi('policy_max_absent_label')}: <strong className="text-text-primary">{config?.maxConsecutiveAbsentDays ?? '—'}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-highlight px-2.5 py-1 font-medium text-text-secondary">
            {tManagerUi('policy_release_seat_label')}:{' '}
            <strong className="text-text-primary">
              {config?.releaseSeatOnSuspend === undefined
                ? '—'
                : tManagerUi(config.releaseSeatOnSuspend ? 'policy_yes' : 'policy_no')}
            </strong>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-highlight px-2.5 py-1 font-medium text-text-secondary">
            {tManagerUi('policy_wa_warning_label')}:{' '}
            <strong className="text-text-primary">
              {config?.sendWhatsappWarning === undefined
                ? '—'
                : tManagerUi(config.sendWhatsappWarning ? 'policy_on' : 'policy_off')}
            </strong>
          </span>
          <span className="text-text-secondary ml-auto">{tManagerUi('managed_by_admin_policy_readonly')}</span>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <Ban size={18} className="text-danger-text" aria-hidden="true" />
              <h2 className="text-xl font-bold text-text-primary tracking-tight">{tManagerUi('suspended_students')}</h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-danger-bg text-danger-text border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-danger" aria-hidden="true" />
                {tManagerUi('active_suspensions_count', { count: filtered.filter((s) => !s.status || s.status === 'SUSPENDED').length })}
              </span>
              {filtered.some((s) => s.status && s.status !== 'SUSPENDED' && !s.hasActivePaymentPromise) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-warning-bg text-warning-text border border-border">
                  {tManagerUi('at_risk_eligible_count', { count: filtered.filter((s) => s.status && s.status !== 'SUSPENDED' && !s.hasActivePaymentPromise).length })}
                </span>
              )}
              {filtered.some((s) => s.hasActivePaymentPromise) && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-info-bg text-info-text border border-border">
                  {tManagerUi('payment_promise_count', { count: filtered.filter((s) => s.hasActivePaymentPromise).length })}
                </span>
              )}
            </div>
            <p className="text-xs text-text-secondary mt-1">{tManagerUi('suspended_students_subtitle')}</p>
          </div>
        </div>

        <ManagerFinanceAutoSuspendFilterBar
          searchQuery={searchQuery}
          shiftFilters={shiftFilters}
          shiftOptions={shiftOptions}
          overdueFilter={overdueFilter}
          hasActiveFilters={Boolean(searchQuery.trim() !== '' || shiftFilters.length > 0 || overdueFilter !== 'all')}
          filteredCount={filtered.length}
          totalCount={suspended.length}
          onSearchChange={(val) => { setSearchQuery(val); setPage(0); }}
          onShiftChange={(vals) => { setShiftFilters(vals); setPage(0); }}
          onOverdueChange={(val) => { setOverdueFilter(val); setPage(0); }}
          onResetFilters={() => { setSearchQuery(''); setShiftFilters([]); setOverdueFilter('all'); setPage(0); }}
          onBulkWhatsApp={handleBulkWa}
        />

        <div className="overflow-x-auto scrollbar-thin">
          <ManagerFinanceAutoSuspendTable
            filtered={filtered}
            paginated={paginated}
            searchQuery={searchQuery}
            totalRows={totalRows}
            startItem={totalRows === 0 ? 0 : effectivePage * pageSize + 1}
            endItem={Math.min((effectivePage + 1) * pageSize, totalRows)}
            pageSize={pageSize}
            effectivePage={effectivePage}
            pageCount={pageCount}
            sortField={sortField}
            sortDirection={sortDirection}
            onToggleSort={(field) => {
              setPage(0);
              setSortDirection((prev) => (sortField === field ? (prev === 'asc' ? 'desc' : 'asc') : 'asc'));
              setSortField(field);
            }}
            onPageSizeChange={(sz) => {
              setPageSize(sz);
              setPage(0);
            }}
            onPrevPage={() => setPage((c) => Math.max(0, c - 1))}
            onNextPage={() => setPage((c) => Math.min(pageCount - 1, c + 1))}
            onSendReminder={setSelectedWhatsAppStudent}
            onRestoreStudent={(student) => setConfirmTarget({ mode: 'reinstate', student })}
            onSuspendStudent={(student) => setConfirmTarget({ mode: 'suspend', student })}
            isMutating={isRestoring || isSuspending}
            onTestKioskScan={(s) => {
              setKioskInitialStudent(s);
              setIsKioskModalOpen(true);
            }}
            remindedStudents={remindedStudents}
            shiftLabels={shiftLabels}
            labels={{
              student: tManagerUi('student'),
              seat: tManagerUi('seat'),
              shift: tManagerUi('shift'),
              lastPaymentDate: tManagerUi('last_payment_date'),
              daysOverdue: tManagerUi('days_overdue'),
              suspendedSince: tManagerUi('suspended_since'),
              actions: tManagerUi('actions'),
              noStudents: tManagerUi('no_students_currently_suspended'),
              sendReminder: tManagerUi('send_reminder'),
              daysSuffix: tManagerUi('d'),
            }}
          />
        </div>
      </div>

      <ManagerFinanceAutoSuspendWhatsAppModal
        isOpen={Boolean(selectedWhatsAppStudent)}
        student={selectedWhatsAppStudent}
        onClose={() => setSelectedWhatsAppStudent(null)}
        onSentSuccess={(studentKey) =>
          setRemindedStudents((prev) => ({
            ...prev,
            [studentKey]: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }))
        }
      />

      <ManagerFinanceAutoSuspendKioskModal isOpen={isKioskModalOpen} onClose={() => setIsKioskModalOpen(false)} suspendedStudents={suspended} initialStudent={kioskInitialStudent} />
      <ManagerFinanceAutoSuspendConfirmModal
        target={confirmTarget}
        releaseSeatOnSuspend={Boolean(config?.releaseSeatOnSuspend)}
        isSubmitting={isRestoring || isSuspending}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (!confirmTarget) return;
          const run = confirmTarget.mode === 'suspend' ? suspendStudent(confirmTarget.student) : restoreStudent(confirmTarget.student);
          void run.finally(() => setConfirmTarget(null));
        }}
      />
    </div>
  );
}
