'use client';
// RESPONSIBILITY: Main Staff Attendance page shell with Daily Roster & Leaves tabs, scoped queries, and fail-safe KPIs (U29-B02..B10).

import { ManagerAttendanceStaffErrorBoundary } from '@/app/frontend_manager/manager_attendance/attendance_staff/components/ManagerAttendanceStaffErrorBoundary';
import { ManagerAttendanceStaffLeavesPanel } from '@/app/frontend_manager/manager_attendance/attendance_staff/components/ManagerAttendanceStaffLeavesPanel';
import { ManagerAttendanceStaffRosterTable } from '@/app/frontend_manager/manager_attendance/attendance_staff/components/ManagerAttendanceStaffRosterTable';
import { useManagerAttendanceStaffData } from '@/app/frontend_manager/manager_attendance/attendance_staff/hooks/useManagerAttendanceStaffData';
import { useManagerAttendanceStaffMutations } from '@/app/frontend_manager/manager_attendance/attendance_staff/hooks/useManagerAttendanceStaffMutations';
import {
  resolveStaffApiErrorMessage,
  todayTenantIsoDate,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/utils/ManagerAttendanceStaffHelpers';
import { CalendarCheck, CalendarOff, RotateCcw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

type ActiveTab = 'roster' | 'leaves';
const ROSTER_PAGE_SIZE = 20;

export function ManagerAttendanceStaffPage() {
  const t = useTranslations('manager.manager_attendance_staff');
  const todayIso = todayTenantIsoDate();
  const [date, setDate] = useState(todayIso);
  const [activeTab, setActiveTab] = useState<ActiveTab>('roster');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const {
    scope,
    roster,
    leaves,
    byStaffId,
    presentCount,
    absentCount,
    pendingLeavesCount,
    rosterQuery,
    attendanceQuery,
    leavesQuery,
  } = useManagerAttendanceStaffData(date);

  const { punchMutation, leaveMutation } = useManagerAttendanceStaffMutations(date, scope);

  const rosterError = rosterQuery.isError || attendanceQuery.isError;
  const kpiPending = rosterQuery.isPending || attendanceQuery.isPending;

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return roster;
    return roster.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.staffCode ?? '').toLowerCase().includes(q) ||
        (s.roleLabel ?? '').toLowerCase().includes(q),
    );
  }, [roster, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRoster.length / ROSTER_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRoster = useMemo(
    () => filteredRoster.slice((safePage - 1) * ROSTER_PAGE_SIZE, safePage * ROSTER_PAGE_SIZE),
    [filteredRoster, safePage],
  );

  return (
    <ManagerAttendanceStaffErrorBoundary
      title={t('errors.boundary_title')}
      description={t('errors.boundary_body')}
      retryLabel={t('actions.retry')}
    >
      <section className="space-y-6 p-4 sm:p-6 min-w-0" data-testid="manager_attendance_staff-page">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold text-text-primary">
              <CalendarCheck size={22} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
              <span>{t('title')}</span>
            </h1>
            <p className="mt-1 text-sm text-text-secondary">{t('subtitle')}</p>
          </div>
          <div>
            <label htmlFor="mgr-staff-att-date" className="block text-xs font-medium text-text-secondary">
              {t('date_label')}
            </label>
            <input
              id="mgr-staff-att-date"
              name="attendanceDate"
              type="date"
              max={todayIso}
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
              data-testid="manager_attendance_staff-date-input"
              className="mt-1 min-h-11 rounded-md border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
          </div>
        </header>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-text-secondary">{t('kpis.active_staff')}</p>
            <p data-testid="manager_attendance_staff-kpi-active" className="mt-1 font-mono text-2xl font-bold text-text-primary">
              {rosterQuery.isError || kpiPending ? '—' : roster.length}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-text-secondary">{t('kpis.present_late')}</p>
            <p data-testid="manager_attendance_staff-kpi-present" className="mt-1 font-mono text-2xl font-bold text-success-text">
              {rosterError || kpiPending ? '—' : presentCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-text-secondary">{t('kpis.absent')}</p>
            <p data-testid="manager_attendance_staff-kpi-absent" className="mt-1 font-mono text-2xl font-bold text-danger-text">
              {rosterError || kpiPending ? '—' : absentCount}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-text-secondary">{t('kpis.pending_leaves')}</p>
            <p data-testid="manager_attendance_staff-kpi-leaves" className="mt-1 font-mono text-2xl font-bold text-warning-text">
              {leavesQuery.isError || leavesQuery.isPending ? '—' : pendingLeavesCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-border pb-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'roster'}
            data-testid="manager_attendance_staff-tab-roster"
            onClick={() => setActiveTab('roster')}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              activeTab === 'roster'
                ? 'bg-primary text-on-primary'
                : 'border border-border bg-card text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <CalendarCheck size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t('tabs.roster')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'leaves'}
            data-testid="manager_attendance_staff-tab-leaves"
            onClick={() => setActiveTab('leaves')}
            className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
              activeTab === 'leaves'
                ? 'bg-primary text-on-primary'
                : 'border border-border bg-card text-text-secondary hover:bg-surface-hover'
            }`}
          >
            <CalendarOff size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t('tabs.leaves')}</span>
          </button>
        </div>

        {activeTab === 'leaves' ? (
          <ManagerAttendanceStaffLeavesPanel
            defaultDate={date}
            roster={roster}
            leaves={leaves}
            isLoading={leavesQuery.isPending}
            isError={leavesQuery.isError}
            error={leavesQuery.error}
            isSubmitting={leaveMutation.isPending}
            onRetry={() => {
              void leavesQuery.refetch();
            }}
            onSubmitLeave={(payload) => leaveMutation.mutateAsync(payload)}
          />
        ) : rosterError ? (
          <div
            role="alert"
            data-testid="manager_attendance_staff-load-error"
            className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <p className="text-sm text-danger-text">
              {resolveStaffApiErrorMessage(rosterQuery.error ?? attendanceQuery.error, t('errors.load_failed'))}
            </p>
            <button
              type="button"
              onClick={() => {
                void rosterQuery.refetch();
                void attendanceQuery.refetch();
              }}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-danger bg-card px-3 text-xs font-semibold text-danger-text"
            >
              <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
              <span>{t('actions.retry')}</span>
            </button>
          </div>
        ) : kpiPending ? (
          <div
            data-testid="manager_attendance_staff-loading"
            className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary min-h-32"
          >
            {t('states.loading_roster')}
          </div>
        ) : roster.length === 0 ? (
          <div
            data-testid="manager_attendance_staff-empty"
            className="rounded-xl border border-border bg-card p-8 text-center text-sm text-text-secondary"
          >
            {t('states.empty_roster')}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative w-full max-w-sm">
                <Search size={16} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  id="mgr-staff-att-search"
                  name="staffSearch"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder={t('search_placeholder')}
                  aria-label={t('search_aria')}
                  data-testid="manager_attendance_staff-search-input"
                  className="min-h-11 w-full rounded-md border border-border-input bg-input pl-9 pr-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                />
              </div>
              <span className="text-xs text-text-secondary font-mono">
                {t('pagination.showing', { count: pagedRoster.length, total: filteredRoster.length })}
              </span>
            </div>
            {filteredRoster.length === 0 ? (
              <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
                {t('states.no_search_matches')}
              </div>
            ) : (
              <ManagerAttendanceStaffRosterTable
                date={date}
                roster={pagedRoster}
                byStaffId={byStaffId}
                isPending={punchMutation.isPending}
                onPunch={(payload) => punchMutation.mutate(payload)}
              />
            )}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-text-secondary">
                <span>{t('pagination.page_of', { page: safePage, total: totalPages })}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    data-testid="manager_attendance_staff-prev-page"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="min-h-11 rounded-md border border-border bg-card px-3 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    {t('pagination.previous')}
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    data-testid="manager_attendance_staff-next-page"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="min-h-11 rounded-md border border-border bg-card px-3 font-semibold text-text-primary hover:bg-surface-hover disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                  >
                    {t('pagination.next')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </ManagerAttendanceStaffErrorBoundary>
  );
}
