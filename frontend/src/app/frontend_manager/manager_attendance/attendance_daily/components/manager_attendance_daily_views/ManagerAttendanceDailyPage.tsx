'use client';

import { ManagerAttendanceDailyLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_empty_states/ManagerAttendanceDailyLoadingState';
import { ManagerAttendanceDailyHeaderBanner } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyHeaderBanner';
import { ManagerAttendanceDailyKpis } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyKpis';
import { ManagerAttendanceDailyTable } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyTable';
import { ManagerAttendanceDailyToolbar } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_views/ManagerAttendanceDailyToolbar';
import { ManagerAttendanceDailyFloorTurnoverQueue } from '@/app/frontend_manager/manager_attendance/attendance_daily/components/manager_attendance_daily_widgets/ManagerAttendanceDailyFloorTurnoverQueue';
import { MANAGER_ATTENDANCE_DAILY_ROUTES } from '@/app/frontend_manager/manager_attendance/attendance_daily/config/manager_attendance_daily.url_config';
import { useManagerAttendanceDailyData } from '@/app/frontend_manager/manager_attendance/attendance_daily/hooks/useManagerAttendanceDailyData';
import type { Student } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyComponentTypes';
import type { ManagerAttendanceDailyMainProps } from '@/app/frontend_manager/manager_attendance/attendance_daily/types/ManagerAttendanceDailyMainTypes';
import { exportManagerAttendanceDailyCsv } from '@/app/frontend_manager/manager_attendance/attendance_daily/utils/ManagerAttendanceDailyCsv';
import { Save } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ManagerAttendanceDailyPage({ view, id, name, phone, smartId }: ManagerAttendanceDailyMainProps) {
  const tManagerUi = useTranslations('manager.manager_attendance.ui');
  const todayStr = toLocalDateInputValue(new Date());
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterdayStr = toLocalDateInputValue(yesterdayDate);

  const [activeTab, setActiveTab] = useState<'roster' | 'turnover'>('roster');
  const [date, setDate] = useState(() => todayStr);
  const [shift, setShift] = useState('All');
  const {
    students,
    setStatus,
    setField,
    evictOverstay: handleEvictOverstay,
    updateTurnoverRecord,
    saveAttendance,
    refetchRoster,
    isLoading,
    isFetching,
    isError,
    error,
  } = useManagerAttendanceDailyData(date);
  const [searchQuery, setSearchQuery] = useState(() => smartId ?? name ?? phone ?? '');
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const shiftLabels: Record<string, string> = {
    Morning: tManagerUi('morning'),
    Afternoon: tManagerUi('afternoon'),
    Evening: tManagerUi('evening'),
  };
  const shiftLabel = (value: string) => (value === 'All' ? tManagerUi('all') : shiftLabels[value] ?? value);

  const handleSyncAttendance = async () => {
    const res = await refetchRoster();
    if (res.isError) {
      toast.error(res.error instanceof Error ? res.error.message : 'Failed to synchronize attendance register', {
        id: 'attendance-daily-sync',
      });
      return;
    }
    toast.success('Attendance roster synchronized with server database', {
      id: 'attendance-daily-sync',
    });
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      const matchShift = shift === 'All' || s.shift === shift;
      const matchSearch = !q || s.name.toLowerCase().includes(q) || s.smartId.toLowerCase().includes(q);
      return matchShift && matchSearch;
    });
  }, [students, shift, searchQuery]);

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
    toast.success(
      `Absentee warning notice dispatched to ${student.name} (${student.smartId}) for ${student.consecutiveAbsent} consecutive days!`,
      { id: `attendance-absent-alert-${student.id}` }
    );
  };

  const dateLabel = useMemo(() => {
    if (date === todayStr) return 'Today';
    if (date === yesterdayStr) return 'Yesterday';
    return date;
  }, [date, todayStr, yesterdayStr]);

  const handleExportCsv = () => {
    exportManagerAttendanceDailyCsv(filtered, dateLabel);
    toast.success('Attendance register exported to CSV', { id: 'attendance-daily-export-csv' });
  };

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
    toast.success('Daily attendance register sent to printer / PDF', { id: 'attendance-daily-print' });
  };

  const handleSaveAttendance = async () => {
    await saveAttendance(dateLabel, marked);
  };

  const turnoverCount = useMemo(
    () =>
      students.filter(
        (s) => Boolean(s.isOverstay) || (s.status === 'present' && Boolean(s.outTime) && s.outTime !== '—'),
      ).length,
    [students],
  );

  if (isLoading && students.length === 0) {
    return <ManagerAttendanceDailyLoadingState />;
  }

  return (
    <div className="space-y-6 w-full max-w-full" data-route-view={view} data-route-id={id}>
      {isError && students.length === 0 && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{error ?? 'Failed to load daily attendance roster.'}</span>
          <button
            type="button"
            onClick={() => void handleSyncAttendance()}
            className="px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <ManagerAttendanceDailyHeaderBanner
        title={tManagerUi('daily_attendance')}
        subtitle={tManagerUi('mark_attendance_for_all_enrolled_students_by_shift')}
        isSyncing={isFetching}
        onSync={() => void handleSyncAttendance()}
        onExportCsv={handleExportCsv}
        onPrint={handlePrint}
      />

      {/* ── View Mode Tabs ── */}
      <div className="flex items-center gap-3 border-b border-border">
        <button
          type="button"
          onClick={() => setActiveTab('roster')}
          className={`pb-3 px-1 text-sm font-semibold border-b-2 motion-safe:transition-all cursor-pointer ${
            activeTab === 'roster' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-primary'
          }`}
        >
          {tManagerUi('roster_tab')}
        </button>
        <Link
          href={MANAGER_ATTENDANCE_DAILY_ROUTES.monthlyHistory}
          className="flex items-center gap-1.5 pb-3 px-1 text-sm font-semibold border-b-2 border-transparent text-text-secondary hover:text-primary motion-safe:transition-all cursor-pointer"
        >
          <span>Monthly Attendance History</span>
        </Link>
        <button
          type="button"
          onClick={() => setActiveTab('turnover')}
          className={`flex items-center gap-1.5 pb-3 px-1 text-sm font-semibold border-b-2 motion-safe:transition-all cursor-pointer ${
            activeTab === 'turnover' ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-primary'
          }`}
        >
          <span>{tManagerUi('turnover_queue_tab')}</span>
          <span className="rounded-full bg-danger-bg text-danger border border-border px-2 py-0.5 text-xs font-bold">{turnoverCount}</span>
        </button>
      </div>

      {activeTab === 'turnover' ? (
        <ManagerAttendanceDailyFloorTurnoverQueue
          students={students}
          onTurnoverAction={updateTurnoverRecord}
        />
      ) : (
        <>
          <ManagerAttendanceDailyToolbar
            date={date}
            setDate={setDate}
            todayStr={todayStr}
            yesterdayStr={yesterdayStr}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            shift={shift}
            setShift={setShift}
            present={present}
            absent={absent}
            late={late}
            startItem={startItem}
            endItem={endItem}
            totalRows={totalRows}
            dateLabel={dateLabel}
            onExportCsv={handleExportCsv}
            onResetPage={() => setPage(0)}
          />

          <ManagerAttendanceDailyKpis
            filtered={filtered}
            dateLabel={dateLabel}
            shift={shift}
            shiftLabel={shiftLabel}
            present={present}
            absent={absent}
            late={late}
            marked={marked}
          />

          <ManagerAttendanceDailyTable
            filtered={filtered}
            paginatedStudents={paginatedStudents}
            shift={shift}
            shiftLabel={shiftLabel}
            dateLabel={dateLabel}
            totalRows={totalRows}
            startItem={startItem}
            endItem={endItem}
            pageSize={pageSize}
            setPageSize={setPageSize}
            page={page}
            setPage={setPage}
            pageCount={pageCount}
            effectivePage={effectivePage}
            onStatusChange={setStatus}
            onFieldChange={setField}
            onSendAlert={handleSendAlert}
            onEvictOverstay={handleEvictOverstay}
          />

          {/* ── Sticky Save Bar ── */}
          <div className="rounded-2xl border border-border bg-card p-4 shadow-md flex items-center justify-between gap-4">
            <p className="text-xs text-text-secondary">
              <strong className="text-primary font-bold">{marked}</strong> {tManagerUi('of')}{' '}
              <strong className="text-primary font-bold">{filtered.length}</strong>{' '}
              {tManagerUi('in_the_local_preview_for')}{' '}
              <strong className="text-primary font-bold">{date}</strong>
            </p>
            <button
              type="button"
              onClick={handleSaveAttendance}
              className="mgr-btn-primary px-4 py-2 rounded-xl text-xs font-semibold shadow-sm inline-flex items-center gap-1.5"
              data-testid="manager-engagement-attendance-save"
            >
              <Save size={14} /> Save Attendance
            </button>
          </div>
        </>
      )}
    </div>
  );
}
