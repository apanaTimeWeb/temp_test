'use client';
// RESPONSIBILITY: Accessible absentee details dialog with masked PII, print notice, leave approval, and WhatsApp action.

import { ManagerAttendanceAbsenteeLeaveSection } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeLeaveSection';
import { MANAGER_ATTENDANCE_ABSENTEE_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/constants/ManagerAttendanceAbsenteeReportConstants';
import { useManagerAttendanceAbsenteeDialogA11y } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeDialogA11y';
import type { ManagerAttendanceAbsenteeReportSampleAbsentee } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/types/ManagerAttendanceAbsenteeReportComponentTypes';
import { formatManagerAbsenteeReportCalendarDate } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportDateFormatting';
import { displayValue } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportDisplayValue';
import { maskAbsenteePhone } from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/utils/ManagerAttendanceAbsenteeReportPhone';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Mail,
  MessageSquare,
  Phone,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useRef } from 'react';

export interface ManagerAttendanceAbsenteeDetailsModalProps {
  isOpen: boolean;
  absentee: ManagerAttendanceAbsenteeReportSampleAbsentee | null;
  isUpdatingLeave?: boolean;
  onClose: () => void;
  onSendWhatsApp: (item: ManagerAttendanceAbsenteeReportSampleAbsentee) => void;
  onMarkExcused?: (smartId: string, reason: string, duration?: string) => void;
  onRevokeExcused?: (smartId: string) => void;
}

export function ManagerAttendanceAbsenteeDetailsModal({
  isOpen,
  absentee,
  isUpdatingLeave = false,
  onClose,
  onSendWhatsApp,
  onMarkExcused,
  onRevokeExcused,
}: ManagerAttendanceAbsenteeDetailsModalProps) {
  const tUi = useTranslations('manager.manager_absentee_report.ui');
  const locale = useLocale();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useModalScrollLock(isOpen && Boolean(absentee));
  useManagerAttendanceAbsenteeDialogA11y(isOpen && Boolean(absentee), dialogRef, onClose);

  if (!isOpen || !absentee) return null;

  const isCritical = absentee.daysAbsent >= MANAGER_ATTENDANCE_ABSENTEE_LIMITS.CRITICAL_DAYS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="absentee-details-modal-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-dialog space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between border-b border-border pb-3 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${
                absentee.excused
                  ? 'bg-info-bg text-info-text border-info'
                  : isCritical
                    ? 'bg-danger-bg text-danger-text border-danger'
                    : 'bg-warning-bg text-warning-text border-warning'
              }`}
              aria-hidden="true"
            >
              {displayValue(absentee.initials)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-highlight border border-border text-text-secondary">
                  {displayValue(absentee.smartId)}
                </span>
                {absentee.shift && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold uppercase bg-primary-subtle text-primary-text border border-border">
                    {absentee.shift}
                  </span>
                )}
                {absentee.excused && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold uppercase bg-info-bg text-info-text border border-info">
                    {tUi('excused_leave_badge')}
                  </span>
                )}
              </div>
              <h2
                id="absentee-details-modal-title"
                className="text-base font-bold text-text-primary mt-1 break-words"
              >
                {displayValue(absentee.name)}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shrink-0"
            aria-label={tUi('close_dialog')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div
          className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
            absentee.excused
              ? 'bg-info-bg border-info text-info-text'
              : isCritical
                ? 'bg-danger-bg border-danger text-danger-text'
                : 'bg-warning-bg border-warning text-warning-text'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {absentee.excused ? (
              <CheckCircle2 size={20} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} strokeWidth={2} className="shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider block">
                {absentee.excused
                  ? tUi('details_excused_title')
                  : isCritical
                    ? tUi('details_critical_title')
                    : tUi('details_concern_title')}
              </span>
              <span className="text-xs text-text-secondary block break-words">
                {absentee.excused
                  ? tUi('details_excused_sub', { reason: absentee.leaveReason || tUi('approved') })
                  : isCritical
                    ? tUi('details_critical_sub')
                    : tUi('details_concern_sub')}
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-2xl font-black font-mono">{absentee.daysAbsent}</span>
            <span className="text-xs font-semibold block">{tUi('days_absent')}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Calendar size={14} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
              {tUi('last_seen')}
            </span>
            <p className="font-semibold text-text-primary">
              {formatManagerAbsenteeReportCalendarDate(absentee.lastSeen, locale)}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} strokeWidth={2} className="text-success-text" aria-hidden="true" />
              {tUi('details_alert_status')}
            </span>
            <p className={`font-semibold ${absentee.notified ? 'text-success-text' : 'text-warning-text'}`}>
              {absentee.notified ? tUi('sample_previously_notified') : tUi('alert_pending')}
            </p>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Phone size={14} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
              {tUi('parent_contact')}
            </span>
            <span className="font-semibold font-mono text-text-primary">
              {maskAbsenteePhone(absentee.parentPhone)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-highlight border border-border space-y-1">
            <span className="text-xs text-text-secondary flex items-center gap-1.5 font-medium">
              <Mail size={14} strokeWidth={2} className="text-info-text" aria-hidden="true" />
              {tUi('details_email_label')}
            </span>
            <p className="font-semibold text-text-primary truncate" title={absentee.parentEmail}>
              {displayValue(absentee.parentEmail)}
            </p>
          </div>
        </div>

        <ManagerAttendanceAbsenteeLeaveSection
          smartId={absentee.smartId}
          excused={absentee.excused}
          leaveReason={absentee.leaveReason}
          isUpdating={isUpdatingLeave}
          onMarkExcused={onMarkExcused}
          onRevokeExcused={onRevokeExcused}
        />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-border">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card"
          >
            <Printer size={16} strokeWidth={2} aria-hidden="true" />
            <span>{tUi('print_notice')}</span>
          </button>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary hover:bg-surface-hover motion-safe:transition-colors cursor-pointer shadow-card"
            >
              {tUi('close')}
            </button>
            <button
              type="button"
              onClick={() => onSendWhatsApp(absentee)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-success hover:opacity-90 text-on-success text-xs font-semibold shadow-card cursor-pointer motion-safe:transition-opacity"
            >
              <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
              <span>{tUi('send_whatsapp_notice')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManagerAttendanceAbsenteeDetailsModal;
