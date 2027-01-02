'use client';
// RESPONSIBILITY: Main orchestrator view for attendance_daily composing header, tabs, filters, KPIs, roster, and turnover queue.

import { ManagerAttendanceDailyLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_empty_states/ManagerAttendanceDailyLoadingState';
import { ManagerAttendanceDailyHeaderBanner } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyHeaderBanner';
import { ManagerAttendanceDailyKpis } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyKpis';
import { ManagerAttendanceDailySectionErrorBoundary } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailySectionErrorBoundary';
import { ManagerAttendanceDailyTable } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyTable';
import { ManagerAttendanceDailyToolbar } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyToolbar';
import { ManagerAttendanceDailyFloorTurnoverQueue } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_widgets/ManagerAttendanceDailyFloorTurnoverQueue';
import {
  MANAGER_ATTENDANCE_DAILY_API,
  MANAGER_ATTENDANCE_DAILY_ROUTES,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import { getCurrentUser } from '@/lib/auth';
import { apiFetch } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { MANAGER_ATTENDANCE_DAILY_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_daily/constants/ManagerAttendanceDailyConstants';
import { useManagerAttendanceDailyData } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyData';
import { useManagerAttendanceDailyDebounce } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyDebounce';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import type { ManagerAttendanceDailyMainProps } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyMainTypes';
import { formatDailyLocalIsoDate } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyCsv';
import { isStudentInTurnoverQueue } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyMapping';
import {
  resolveDailyAttendanceErrorMessage,
  type DailyAttendanceErrorKey,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyErrorHelpers';
import {
  MultiSelectDropdown,
  splitIndividualFilterTokens,
} from '@/components/ui/select/MultiSelectDropdown';
import { Loader2, Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerAttendanceDailyPage({ view, id, name, phone, smartId }: ManagerAttendanceDailyMainProps) {
  const tUi = useTranslations('manager.manager_attendance.ui');
  const tErrors = useTranslations('manager.manager_attendance.errors');
  const todayStr = formatDailyLocalIsoDate(new Date());
  const yest = new Date();
  yest.setDate(yest.getDate() - 1);
  const yesterdayStr = formatDailyLocalIsoDate(yest);

  const [activeTab, setActiveTab] = useState<'roster' | 'turnover'>('roster');
  const [date, setDate] = useState(() => todayStr);
  const [selectedShifts, setSelectedShifts] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState(() => smartId ?? name ?? phone ?? '');
  const debouncedSearch = useManagerAttendanceDailyDebounce(searchQuery, MANAGER_ATTENDANCE_DAILY_LIMITS.DEBOUNCE_MS);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const sessionUser = getCurrentUser('manager');
  const shiftScopeKey = `${sessionUser?.tenantId ?? sessionUser?.libraryId ?? 'anon'}:${sessionUser?.branchId ?? 'all'}:${sessionUser?.id ?? 'anon'}`;
  const data = useManagerAttendanceDailyData(date);
  const shiftsQuery = useQuery({
    queryKey: ['manager', 'attendance_daily', 'shifts', shiftScopeKey],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiFetch<Array<{ id: string; name: string }>>(MANAGER_ATTENDANCE_DAILY_API.SHIFTS, { method: 'GET' });
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });
  const shiftOptions = useMemo(() => {
    const apiNames = splitIndividualFilterTokens((shiftsQuery.data ?? []).map((sh) => sh.name));
    if (apiNames.length > 0) return apiNames.sort((a, b) => a.localeCompare(b));
    return splitIndividualFilterTokens(data.students.map((s) => s.shift)).sort((a, b) => a.localeCompare(b));
  }, [shiftsQuery.data, data.students]);

  const shiftLabel = (value: string) => {
    const map: Record<string, string> = {
      All: tUi('all_shifts'),
      Morning: tUi('morning'),
      Afternoon: tUi('afternoon'),
      Evening: tUi('evening'),
      Night: tUi('night'),
      'Full Day': tUi('full_day'),
    };
    return map[value] ?? value;
  };
  const shiftSummary = selectedShifts.length === 0 ? 'All' : selectedShifts.length === 1 ? selectedShifts[0] : tUi('shifts_selected_count', { count: selectedShifts.length });

  const handleSync = async () => {
    const res = await data.refetchRoster();
    if (res.isError) {
      toast.error(resolveDailyAttendanceErrorMessage(res.error, (k: DailyAttendanceErrorKey) => tErrors(k)), {
        id: 'attendance-daily-sync',
      });
      return;
    }
    toast.success(tUi('toast_sync_success'), { id: 'attendance-daily-sync' });
  };

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const selectedSet = new Set(selectedShifts.map((s) => s.trim().toLowerCase()));
    return data.students.filter((s) => {
      const studentTokens = splitIndividualFilterTokens([s.shift]).map((tok) => tok.toLowerCase());
      const matchShift = selectedSet.size === 0 || studentTokens.some((tok) => selectedSet.has(tok));
      const matchSearch = !q || s.name.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q);
      return matchShift && matchSearch;
    });
  }, [data.students, selectedShifts, debouncedSearch]);

  const totalRows = filtered.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const effectivePage = Math.min(page, pageCount - 1);
  const paginatedStudents = filtered.slice(effectivePage * pageSize, (effectivePage + 1) * pageSize);
  const startItem = totalRows === 0 ? 0 : effectivePage * pageSize + 1;
  const endItem = Math.min((effectivePage + 1) * pageSize, totalRows);

  const marked = filtered.filter((s) => s.status !== null).length;
  const present = filtered.filter((s) => s.status === 'present').length;
  const absent = filtered.filter((s) => s.status === 'absent').length;
  const late = filtered.filter((s) => s.status === 'late').length;

  const handleSendAlert = (student: Student) => {
    toast.info(tUi('toast_use_absentee_report', { name: student.name }), {
      id: `attendance-absent-alert-${student.id}`,
    });
  };

  const dateLabel = date === todayStr ? tUi('date_today') : date === yesterdayStr ? tUi('date_yesterday') : date;

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
    toast.success(tUi('toast_print_sent'), { id: 'attendance-daily-print' });
  };

  const turnoverCount = useMemo(
    () => data.students.filter(isStudentInTurnoverQueue).length,
    [data.students],
  );

  if (data.isLoading && data.students.length === 0) return <ManagerAttendanceDailyLoadingState />;

  return (
    <div className="space-y-6 w-full max-w-full" data-route-view={view} data-route-id={id}>
      {data.isError && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{data.error ?? tErrors('LOAD_FAILED')}</span>
          <button type="button" onClick={() => void handleSync()} className="min-h-11 px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAttendanceDailyHeaderBanner
        title={tUi('daily_attendance')}
        subtitle={tUi('mark_attendance_for_all_enrolled_students_by_shift')}
        isSyncing={data.isFetching}
        isExportingServerCsv={data.isExportingCsv}
        onSync={() => void handleSync()}
        onExportServerCsv={() => void data.exportServerCsv()}
        onPrint={handlePrint}
      />

      <div role="tablist" className="flex items-center gap-4 border-b border-border overflow-x-auto">
        <button
          type="button" role="tab" aria-selected={activeTab === 'roster'} onClick={() => setActiveTab('roster')}
          className={`min-h-11 pb-2 px-1 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'roster' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          {tUi('roster_tab')}
        </button>
        <Link href={MANAGER_ATTENDANCE_DAILY_ROUTES.monthlyHistory} className="inline-flex min-h-11 items-center pb-2 px-1 text-sm font-semibold border-b-2 border-transparent text-text-secondary hover:text-text-primary whitespace-nowrap">
          {tUi('monthly_history_tab')}
        </Link>
        <button
          type="button" role="tab" aria-selected={activeTab === 'turnover'} onClick={() => setActiveTab('turnover')}
          className={`inline-flex min-h-11 items-center gap-1.5 pb-2 px-1 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer ${
            activeTab === 'turnover' ? 'border-primary text-primary-text' : 'border-transparent text-text-secondary hover:text-text-primary'
          }`}
        >
          <span>{tUi('turnover_queue_tab')}</span>
          <span className="rounded-full bg-danger-bg text-danger-text border border-danger px-2 py-0.5 text-xs font-bold">{turnoverCount}</span>
        </button>
      </div>

      {activeTab === 'turnover' ? (
        <ManagerAttendanceDailySectionErrorBoundary sectionName="turnover" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
          <ManagerAttendanceDailyFloorTurnoverQueue students={data.students} isBusy={data.isMarking} onTurnoverAction={data.updateTurnoverRecord} />
        </ManagerAttendanceDailySectionErrorBoundary>
      ) : (
        <>
          <ManagerAttendanceDailySectionErrorBoundary sectionName="toolbar" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
            <ManagerAttendanceDailyToolbar
              date={date} setDate={setDate} todayStr={todayStr} yesterdayStr={yesterdayStr}
              searchQuery={searchQuery} setSearchQuery={setSearchQuery} selectedShifts={selectedShifts} setSelectedShifts={setSelectedShifts}
              shiftOptions={shiftOptions}
              present={present} absent={absent} late={late} startItem={startItem} endItem={endItem} totalRows={totalRows}
              onResetPage={() => setPage(0)}
            />
          </ManagerAttendanceDailySectionErrorBoundary>

          <ManagerAttendanceDailySectionErrorBoundary sectionName="kpis" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
            <ManagerAttendanceDailyKpis filtered={filtered} dateLabel={dateLabel} shift={shiftSummary} shiftLabel={shiftLabel} present={present} absent={absent} late={late} marked={marked} isError={data.isError} />
          </ManagerAttendanceDailySectionErrorBoundary>

          <ManagerAttendanceDailySectionErrorBoundary sectionName="table" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
            <ManagerAttendanceDailyTable
              filtered={filtered} paginatedStudents={paginatedStudents} shift={shiftSummary} shiftLabel={shiftLabel} dateLabel={dateLabel}
              totalRows={totalRows} startItem={startItem} endItem={endItem} pageSize={pageSize} setPageSize={setPageSize}
              page={page} setPage={setPage} pageCount={pageCount} effectivePage={effectivePage}
              onStatusChange={data.setStatus} onFieldChange={data.setField} onMarkOut={data.markOut} onSendAlert={handleSendAlert}
              onEvictOverstay={(student) => void data.evictOverstay(student)}
            />
          </ManagerAttendanceDailySectionErrorBoundary>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-text-secondary">
              {tUi('save_bar_summary', { marked, total: filtered.length, date })}
            </p>
            <button
              type="button"
              disabled={data.isSaving}
              onClick={() => void data.saveAttendance(dateLabel, marked)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-card hover:opacity-90 disabled:opacity-50 cursor-pointer"
              data-testid="manager-engagement-attendance-save"
            >
              {data.isSaving ? <Loader2 size={16} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={16} strokeWidth={2} aria-hidden="true" />}
              <span>{data.isSaving ? tUi('saving_btn') : tUi('save_attendance_btn')}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
