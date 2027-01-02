'use client';
// RESPONSIBILITY: Main orchestrator view for attendance_absentee_report composing header, filters, KPIs, table, and dialogs.

import { createManagerAbsenteeReportAbsenteeColumns } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_table_parts/ManagerAttendanceAbsenteeReportColumns';
import ManagerAttendanceAbsenteeReportNativeTable from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_table_parts/ManagerAttendanceAbsenteeReportNativeTable';
import { ManagerAttendanceAbsenteeBulkWhatsAppModal } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeBulkWhatsAppModal';
import { ManagerAttendanceAbsenteeDetailsModal } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeDetailsModal';
import { ManagerAttendanceAbsenteeHeader } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeHeader';
import { ManagerAttendanceAbsenteeKpis } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeKpis';
import { ManagerAttendanceAbsenteeLoadingState } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeLoadingState';
import { ManagerAttendanceAbsenteeSectionErrorBoundary } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeSectionErrorBoundary';
import { ManagerAttendanceAbsenteeTimeHorizonBar } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeTimeHorizonBar';
import { ManagerAttendanceAbsenteeToolbar } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeToolbar';
import { MANAGER_ATTENDANCE_ABSENTEE_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { useManagerAttendanceAbsenteeDebounce } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeDebounce';
import { useManagerAttendanceAbsenteeFilters } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeFilters';
import { useManagerAttendanceAbsenteeReportData } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeReportData';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import type { ManagerAttendanceAbsenteeReportMainProps } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportMainTypes';
import { formatAbsenteeLocalIsoDate } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportCsv';
import { buildSafeWhatsAppUrl, maskAbsenteePhone } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { recordManualWhatsappDispatch } from '@/lib/whatsapp-log';
import { MANAGER_ATTENDANCE_ABSENTEE_REPORT_API } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/config/manager_attendance_absentee_report.url_config';
import { useScopedShiftNames } from '@/lib/useScopedShiftNames';
import { splitIndividualFilterTokens } from '@/components/ui/select/MultiSelectDropdown';
import { CheckCircle2, Eye, MessageSquare } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from '@/lib/toast';

export default function ManagerAttendanceAbsenteeReportPage({ view, id }: ManagerAttendanceAbsenteeReportMainProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const tErrors = useTranslations('manager.manager_absentee_report.errors');
  const locale = useLocale();
  const filters = useManagerAttendanceAbsenteeFilters();
  const debouncedSearch = useManagerAttendanceAbsenteeDebounce(filters.searchQuery, MANAGER_ATTENDANCE_ABSENTEE_LIMITS.DEBOUNCE_MS);
  const shiftFilters = useMemo(
    () => (filters.shift === 'All' || !filters.shift.trim() ? [] : filters.shift.split(',').map((s) => s.trim()).filter(Boolean)),
    [filters.shift],
  );
  const serverFilters = useMemo(() => ({
    ...(filters.threshold !== 'all' ? { minDays: Number(filters.threshold) } : {}),
    ...(shiftFilters.length > 0 ? { shift: shiftFilters.join(',') } : {}),
    ...(filters.alertStatusFilter !== 'all' ? { alertStatus: filters.alertStatusFilter } : {}),
    ...(filters.leaveStatusFilter !== 'all' ? { leaveStatus: filters.leaveStatusFilter } : {}),
    ...(filters.timeHorizon !== 'all' ? { timeHorizon: filters.timeHorizon } : {}),
    ...(filters.timeHorizon === 'custom' && filters.customStartDate ? { fromDate: filters.customStartDate } : {}),
    ...(filters.timeHorizon === 'custom' && filters.customEndDate ? { toDate: filters.customEndDate } : {}),
    ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
  }), [filters.threshold, shiftFilters, filters.alertStatusFilter, filters.leaveStatusFilter, filters.timeHorizon, filters.customStartDate, filters.customEndDate, debouncedSearch]);
  const data = useManagerAttendanceAbsenteeReportData(undefined, serverFilters);
  const apiShiftNames = useScopedShiftNames(MANAGER_ATTENDANCE_ABSENTEE_REPORT_API.SHIFTS, 'manager_absentee_report', 'manager');
  const [knownShifts, setKnownShifts] = useState<string[]>([]);
  useEffect(() => {
    setKnownShifts((prev) => {
      const next = splitIndividualFilterTokens([...prev, ...apiShiftNames, ...data.rowsList.map((r) => r.shift)]).sort((a, b) => a.localeCompare(b));
      return next.length === prev.length && next.every((v, i) => v === prev[i]) ? prev : next;
    });
  }, [apiShiftNames, data.rowsList]);
  const [isBulkWhatsAppOpen, setIsBulkWhatsAppOpen] = useState(false);
  const [selectedAbsentee, setSelectedAbsentee] = useState<ManagerAttendanceAbsenteeReportSampleAbsentee | null>(null);
  const shiftLabels = useMemo<Record<string, string>>(() => ({ Morning: tUi('morning'), Afternoon: tUi('afternoon'), Evening: tUi('evening'), Night: tUi('night'), 'Full Day': tUi('full_day') }), [tUi]);
  const handleAlertWhatsApp = useCallback(async (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => {
    const body = tUi('wa_tmpl_standard_body', { name: item.name, smartId: item.smartId, shift: item.shift, daysAbsent: item.daysAbsent, lastSeen: item.lastSeen });
    const url = buildSafeWhatsAppUrl(item.parentPhone, body);
    if (!url) { toast.warning(tUi('toast_no_phone', { name: item.name }), { id: `absentee-no-phone-${item.smartId}` }); return; }
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) popup.opener = null;
    recordManualWhatsappDispatch({ recipientPhone: item.parentPhone, messageContent: body, messageType: 'absentee' });
    const ok = await data.notifyParent(item, body);
    if (ok && selectedAbsentee && selectedAbsentee.smartId === item.smartId) setSelectedAbsentee({ ...selectedAbsentee, notified: true });
  }, [data, selectedAbsentee, tUi]);
  const handleMarkExcused = useCallback(async (smartId: string, reason: string, duration?: string) => {
    const ok = await data.markExcused(smartId, reason, duration);
    if (ok && selectedAbsentee && selectedAbsentee.smartId === smartId) setSelectedAbsentee({ ...selectedAbsentee, excused: true, leaveReason: reason, leaveDuration: duration });
  }, [data, selectedAbsentee]);
  const handleRevokeExcused = useCallback(async (smartId: string) => {
    const ok = await data.revokeExcused(smartId);
    if (ok && selectedAbsentee && selectedAbsentee.smartId === smartId) setSelectedAbsentee({ ...selectedAbsentee, excused: false, leaveReason: undefined });
  }, [data, selectedAbsentee]);

  const timeFilteredRows = useMemo(() => {
    if (filters.timeHorizon === 'all') return data.rowsList;
    const now = new Date();
    const todayStr = formatAbsenteeLocalIsoDate(now);
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return data.rowsList.filter((r) => {
      const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(r.lastSeen.trim());
      const recDate = match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : new Date(r.lastSeen);
      if (Number.isNaN(recDate.getTime())) return false;
      const dateStr = formatAbsenteeLocalIsoDate(recDate);
      if (filters.timeHorizon === 'today') return dateStr === todayStr;
      if (filters.timeHorizon === 'this_week') {
        const diffDays = (todayStart - new Date(recDate.getFullYear(), recDate.getMonth(), recDate.getDate()).getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }
      if (filters.timeHorizon === 'this_month') {
        return recDate.getFullYear() === now.getFullYear() && recDate.getMonth() === now.getMonth();
      }
      if (filters.customStartDate && dateStr < filters.customStartDate) return false;
      if (filters.customEndDate && dateStr > filters.customEndDate) return false;
      return true;
    });
  }, [data.rowsList, filters.timeHorizon, filters.customStartDate, filters.customEndDate]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const thr = filters.threshold === 'all' ? 0 : Number.parseInt(filters.threshold, 10);
    const wantedShifts = new Set(shiftFilters.map((s) => s.trim().toLowerCase()));
    return timeFilteredRows.filter((r) => {
      if (filters.leaveStatusFilter !== 'on_leave' && !r.excused && r.daysAbsent < thr) return false;
      if (wantedShifts.size > 0 && !splitIndividualFilterTokens([r.shift]).map((t) => t.toLowerCase()).some((t) => wantedShifts.has(t))) return false;
      if (filters.alertStatusFilter === 'notified' && !r.notified) return false;
      if (filters.alertStatusFilter === 'pending' && r.notified) return false;
      if (filters.leaveStatusFilter === 'unexcused_risk' && r.excused) return false;
      if (filters.leaveStatusFilter === 'on_leave' && !r.excused) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.smartId.toLowerCase().includes(q) ||
        r.parentPhone.includes(q) ||
        r.parentEmail.toLowerCase().includes(q)
      );
    });
  }, [timeFilteredRows, filters.threshold, shiftFilters, filters.alertStatusFilter, filters.leaveStatusFilter, debouncedSearch]);

  const critical = filtered.filter((r) => r.daysAbsent >= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.CRITICAL_DAYS && !r.excused);
  const moderate = filtered.filter((r) => r.daysAbsent >= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.MODERATE_DAYS && r.daysAbsent < MANAGER_ATTENDANCE_ABSENTEE_LIMITS.CRITICAL_DAYS && !r.excused);
  const onLeaveStudents = filtered.filter((r) => Boolean(r.excused));
  const notifiedCount = filtered.filter((r) => r.notified).length;

  const handleResetFilters = () => {
    filters.resetFilters();
    toast.info(tUi('toast_filters_reset'), { id: 'absentee-filters-reset' });
  };

  const badgeClass = (d: number) =>
    d >= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.CRITICAL_DAYS
      ? 'bg-danger-bg text-danger-text border-danger'
      : 'bg-warning-bg text-warning-text border-warning';

  const colDefs = useMemo(
    () =>
      createManagerAbsenteeReportAbsenteeColumns(
        {
          student: tUi('student'), smartId: tUi('smart_id'), shift: tUi('shift'),
          daysAbsent: tUi('days_absent'), days: tUi('days'), lastSeen: tUi('last_seen'),
          parentContact: tUi('parent_contact'), actions: tUi('actions'),
          samplePreviouslyNotified: tUi('sample_previously_notified'),
          excusedLeave: tUi('excused_leave_badge'), approved: tUi('approved'),
          whatsappButton: tUi('whatsapp_btn'),
          viewProfileAria: (name) => tUi('view_profile_aria', { name }),
          emailParentAria: (name) => tUi('email_parent_aria', { name }),
          whatsappAria: (name) => tUi('whatsapp_aria', { name }),
          locale,
        },
        shiftLabels, badgeClass, (item) => void handleAlertWhatsApp(item), (item) => setSelectedAbsentee(item),
      ),
    [tUi, locale, shiftLabels, handleAlertWhatsApp],
  );

  if (data.isLoading && data.rowsList.length === 0) return <ManagerAttendanceAbsenteeLoadingState />;

  return (
    <div className="space-y-6" data-route-view={view} data-route-id={id}>
      {data.isError && (
        <div role="alert" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="text-xs font-semibold text-danger-text">{data.error ?? tErrors('LOAD_FAILED')}</span>
          <button type="button" onClick={() => void data.refetchReport()} className="min-h-11 px-3 py-1.5 rounded-lg border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
            {tErrors('RETRY')}
          </button>
        </div>
      )}

      <ManagerAttendanceAbsenteeHeader
        title={tUi('absentee_report_23bf56')}
        subtitle={tUi('students_with_consecutive_absences_requiring_attention')}
        filteredCount={filtered.length}
        isExportingServerCsv={data.isExportingCsv}
        onPrint={() => window.print()}
        onExportServerCsv={() => void data.exportServerCsv(serverFilters)}
        onOpenBulkWhatsApp={() => setIsBulkWhatsAppOpen(true)}
      />

      <ManagerAttendanceAbsenteeTimeHorizonBar
        timeHorizon={filters.timeHorizon} onChangeTimeHorizon={filters.setTimeHorizon}
        customStartDate={filters.customStartDate} onCustomStartDateChange={filters.setCustomStartDate}
        customEndDate={filters.customEndDate} onCustomEndDateChange={filters.setCustomEndDate}
      />

      <ManagerAttendanceAbsenteeSectionErrorBoundary sectionName="kpis" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <ManagerAttendanceAbsenteeKpis totalFiltered={filtered.length} threshold={filters.threshold} criticalCount={critical.length} moderateCount={moderate.length} onLeaveCount={onLeaveStudents.length} notifiedCount={notifiedCount} isError={data.isError} />
      </ManagerAttendanceAbsenteeSectionErrorBoundary>

      <ManagerAttendanceAbsenteeSectionErrorBoundary sectionName="toolbar" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <ManagerAttendanceAbsenteeToolbar
          shiftFilters={shiftFilters}
          shiftOptions={knownShifts}
          onShiftFiltersChange={(next) => filters.setShift(next.length > 0 ? next.join(',') : 'All')}
          alertStatusFilter={filters.alertStatusFilter} onAlertStatusChange={filters.setAlertStatusFilter}
          leaveStatusFilter={filters.leaveStatusFilter} onLeaveStatusChange={filters.setLeaveStatusFilter}
          searchQuery={filters.searchQuery} onSearchChange={filters.setSearchQuery}
          threshold={filters.threshold} onThresholdChange={filters.setThreshold}
          hasActiveFilters={filters.hasActiveFilters} onResetFilters={handleResetFilters}
          criticalCount={critical.length} moderateCount={moderate.length}
        />
      </ManagerAttendanceAbsenteeSectionErrorBoundary>

      <ManagerAttendanceAbsenteeSectionErrorBoundary sectionName="table" fallbackTitle={tErrors('SECTION_FAILED')} retryLabel={tErrors('RETRY')}>
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card">
          {data.isError && filtered.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-sm font-semibold text-danger-text">{tErrors('SECTION_FAILED')}</p>
              <button type="button" onClick={() => void data.refetchReport()} className="min-h-11 px-4 py-1.5 rounded-xl border border-danger bg-card text-xs font-semibold text-danger-text hover:bg-surface-hover cursor-pointer">
                {tErrors('RETRY')}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center gap-2">
              <CheckCircle2 size={40} strokeWidth={1.75} className="text-success-text" aria-hidden="true" />
              <p className="text-base font-semibold text-text-primary">{tUi('no_absentees_above_threshold')}</p>
              <p className="text-xs text-text-secondary max-w-md">{tUi('all_students_have_great_attendance_above_the_selected_th_12de3c')}</p>
              {filters.hasActiveFilters && (
                <button type="button" onClick={handleResetFilters} className="mt-3 min-h-11 px-4 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer">
                  {tUi('reset_filters')}
                </button>
              )}
            </div>
          ) : (
            <ManagerAttendanceAbsenteeReportNativeTable
              getRowKey={(row) => row.id}
              rows={filtered}
              columns={colDefs}
              renderMobileCard={(item) => (
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-text-primary truncate">{item.name}</p>
                      <p className="text-xs text-text-secondary font-mono">{item.smartId} · {shiftLabels[item.shift] ?? item.shift}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold border shrink-0 ${item.excused ? 'bg-info-bg text-info-text border-info' : badgeClass(item.daysAbsent)}`}>
                      {item.excused ? tUi('excused_leave_badge') : `${item.daysAbsent} ${tUi('days')}`}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary font-mono">{maskAbsenteePhone(item.parentPhone)}</p>
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={() => setSelectedAbsentee(item)} className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg border border-border text-xs font-semibold text-info-text">
                      <Eye size={14} strokeWidth={2} aria-hidden="true" /><span>{tUi('action_view')}</span>
                    </button>
                    {!item.notified && (
                      <button type="button" onClick={() => void handleAlertWhatsApp(item)} className="inline-flex min-h-11 items-center gap-1 px-3 rounded-lg bg-success text-on-success text-xs font-semibold">
                        <MessageSquare size={14} strokeWidth={2} aria-hidden="true" /><span>{tUi('whatsapp_btn')}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
              labels={{
                previous: tUi('previous_page'), next: tUi('next_page'), rowsPerPage: tUi('rows_per_page'),
                pageOf: (c, t) => tUi('page_of', { current: c, total: t }),
                range: (s, e, t) => tUi('pagination_showing', { start: s, end: e, total: t }),
              }}
            />
          )}
        </div>
      </ManagerAttendanceAbsenteeSectionErrorBoundary>

      <ManagerAttendanceAbsenteeDetailsModal
        isOpen={Boolean(selectedAbsentee)} absentee={selectedAbsentee} isUpdatingLeave={data.isUpdatingLeave}
        onClose={() => setSelectedAbsentee(null)} onSendWhatsApp={(item) => void handleAlertWhatsApp(item)}
        onMarkExcused={(sid, reason, dur) => void handleMarkExcused(sid, reason, dur)}
        onRevokeExcused={(sid) => void handleRevokeExcused(sid)}
      />

      <ManagerAttendanceAbsenteeBulkWhatsAppModal
        isOpen={isBulkWhatsAppOpen} onClose={() => setIsBulkWhatsAppOpen(false)} absentees={filtered}
        isSubmitting={data.isSendingBulk}
        onComplete={async () => {
          const ok = await data.dispatchBulkAlerts(serverFilters);
          if (ok) setIsBulkWhatsAppOpen(false);
        }}
      />
    </div>
  );
}
