// RESPONSIBILITY: Column definitions for absentee report table with masked phone PII and localized actions.

import type {
  ManagerAttendanceAbsenteeReportAbsenteeColumnLabels,
  ManagerAttendanceAbsenteeReportSampleAbsentee,
  NativeCellParams,
  NativeColumn,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { formatManagerAbsenteeReportCalendarDate } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportDateFormatting';
import { displayValue } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportDisplayValue';
import { maskAbsenteePhone } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { Eye, Mail, MessageSquare, Phone } from 'lucide-react';

export type { ManagerAttendanceAbsenteeReportAbsenteeColumnLabels };

export function createManagerAbsenteeReportAbsenteeColumns(
  labels: ManagerAttendanceAbsenteeReportAbsenteeColumnLabels,
  shiftLabels: Record<string, string>,
  badgeClass: (daysAbsent: number) => string,
  onAlertWhatsApp?: (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => void,
  onViewDetails?: (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => void,
): NativeColumn<ManagerAttendanceAbsenteeReportSampleAbsentee>[] {
  return [
    {
      field: 'name',
      headerName: labels.student,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => (
        <div className="flex items-center gap-2.5 py-1">
          <div
            className="w-8 h-8 rounded-lg bg-primary-subtle text-primary-text text-xs font-bold flex items-center justify-center shrink-0 border border-border"
            aria-hidden="true"
          >
            {displayValue(params.data?.initials)}
          </div>
          <span className="font-semibold text-text-primary text-xs">{displayValue(params.value)}</span>
        </div>
      ),
    },
    {
      field: 'smartId',
      headerName: labels.smartId,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => (
        <span className="font-mono text-xs text-text-secondary">{displayValue(params.value)}</span>
      ),
    },
    {
      field: 'shift',
      headerName: labels.shift,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs border border-border bg-surface-highlight text-text-secondary font-medium">
          {shiftLabels[String(params.value)] ?? displayValue(params.value)}
        </span>
      ),
    },
    {
      field: 'daysAbsent',
      headerName: labels.daysAbsent,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => {
        if (params.data?.excused) {
          return (
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-info-bg text-info-text border border-info w-fit">
                {labels.excusedLeave}
              </span>
              <span
                className="text-xs text-text-secondary truncate max-w-[140px]"
                title={params.data.leaveReason}
              >
                {params.data.leaveReason || labels.approved} ({params.value} {labels.days})
              </span>
            </div>
          );
        }
        return (
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${badgeClass(
              Number(params.value),
            )}`}
          >
            {params.value} {labels.days}
          </span>
        );
      },
    },
    {
      field: 'lastSeen',
      headerName: labels.lastSeen,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => (
        <span className="text-xs text-text-secondary whitespace-nowrap">
          {formatManagerAbsenteeReportCalendarDate(String(params.value ?? ''), labels.locale)}
        </span>
      ),
    },
    {
      field: 'parentPhone',
      headerName: labels.parentContact,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => (
        <div className="flex flex-col gap-0.5 text-xs">
          <span className="font-mono flex items-center gap-1 text-text-primary">
            <Phone size={12} strokeWidth={2} className="text-success-text shrink-0" aria-hidden="true" />
            {maskAbsenteePhone(String(params.value ?? ''))}
          </span>
          {params.data?.parentEmail && (
            <span className="text-text-secondary flex items-center gap-1 truncate max-w-[170px]">
              <Mail size={12} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
              {params.data.parentEmail}
            </span>
          )}
        </div>
      ),
    },
    {
      headerName: labels.actions,
      sortable: false,
      cellRenderer: (params: NativeCellParams<ManagerAttendanceAbsenteeReportSampleAbsentee>) => {
        const item = params.data;
        if (!item) return null;

        return (
          <div className="flex items-center gap-1.5 justify-end">
            {onViewDetails && (
              <button
                type="button"
                onClick={() => onViewDetails(item)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg motion-safe:transition-colors cursor-pointer"
                aria-label={labels.viewProfileAria(item.name)}
              >
                <Eye size={16} strokeWidth={2} aria-hidden="true" />
              </button>
            )}

            {item.parentEmail && (
              <a
                href={`mailto:${encodeURIComponent(item.parentEmail)}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-info-text hover:bg-info-bg motion-safe:transition-colors"
                aria-label={labels.emailParentAria(item.name)}
              >
                <Mail size={16} strokeWidth={2} aria-hidden="true" />
              </a>
            )}

            {item.notified ? (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-surface-highlight border border-border text-text-secondary whitespace-nowrap">
                {labels.samplePreviouslyNotified}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onAlertWhatsApp?.(item)}
                className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-success hover:opacity-90 text-on-success shadow-card motion-safe:transition-opacity cursor-pointer whitespace-nowrap"
                aria-label={labels.whatsappAria(item.name)}
              >
                <MessageSquare size={14} strokeWidth={2} aria-hidden="true" />
                <span>{labels.whatsappButton}</span>
              </button>
            )}
          </div>
        );
      },
    },
  ];
}
