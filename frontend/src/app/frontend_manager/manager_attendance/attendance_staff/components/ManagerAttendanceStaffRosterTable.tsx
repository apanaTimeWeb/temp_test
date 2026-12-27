'use client';
// RESPONSIBILITY: Responsive staff attendance roster (desktop table + <768px mobile card-stack) with tenant-TZ punch formatting (U29-B02, U29-B10).

import type {
  ManagerStaffAttendanceRecord,
  ManagerStaffRosterItem,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import type { PunchIntentPayload } from '@/app/frontend_manager/manager_attendance/attendance_staff/hooks/useManagerAttendanceStaffMutations';
import {
  formatStaffPunchTime,
  getStaffStatusBadgeClass,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/utils/ManagerAttendanceStaffHelpers';
import { displayValue } from '@/lib/display_value';
import { Clock, LogIn, LogOut, Umbrella, UserX } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface Props {
  readonly date: string;
  readonly roster: readonly ManagerStaffRosterItem[];
  readonly byStaffId: ReadonlyMap<string, ManagerStaffAttendanceRecord>;
  readonly isPending: boolean;
  readonly onPunch: (payload: PunchIntentPayload) => void;
}

export function ManagerAttendanceStaffRosterTable({ date, roster, byStaffId, isPending, onPunch }: Props) {
  const t = useTranslations('manager.manager_attendance_staff');

  const renderActions = (staff: ManagerStaffRosterItem) => (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={isPending}
        data-testid={`manager_attendance_staff-punch-in-${staff.id}`}
        onClick={() =>
          onPunch({
            staffId: staff.id,
            attendanceDate: date,
            action: 'CHECK_IN',
            status: 'PRESENT',
            ...(staff.shiftType ? { shiftName: staff.shiftType } : {}),
          })
        }
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
      >
        <LogIn size={14} strokeWidth={2} aria-hidden="true" />
        <span>{t('actions.punch_in')}</span>
      </button>
      <button
        type="button"
        disabled={isPending}
        data-testid={`manager_attendance_staff-punch-out-${staff.id}`}
        onClick={() => onPunch({ staffId: staff.id, attendanceDate: date, action: 'CHECK_OUT' })}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-semibold text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
      >
        <LogOut size={14} strokeWidth={2} aria-hidden="true" />
        <span>{t('actions.punch_out')}</span>
      </button>
      <button
        type="button"
        disabled={isPending}
        data-testid={`manager_attendance_staff-mark-late-${staff.id}`}
        onClick={() => onPunch({ staffId: staff.id, attendanceDate: date, action: 'MARK', status: 'LATE' })}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-warning bg-warning-bg px-3 text-xs font-semibold text-warning-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
      >
        <Clock size={14} strokeWidth={2} aria-hidden="true" />
        <span>{t('actions.mark_late')}</span>
      </button>
      <button
        type="button"
        disabled={isPending}
        data-testid={`manager_attendance_staff-mark-leave-${staff.id}`}
        onClick={() => onPunch({ staffId: staff.id, attendanceDate: date, action: 'MARK', status: 'ON_LEAVE' })}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-info bg-info-bg px-3 text-xs font-semibold text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
      >
        <Umbrella size={14} strokeWidth={2} aria-hidden="true" />
        <span>{t('actions.mark_on_leave')}</span>
      </button>
      <button
        type="button"
        disabled={isPending}
        data-testid={`manager_attendance_staff-mark-absent-${staff.id}`}
        onClick={() => onPunch({ staffId: staff.id, attendanceDate: date, action: 'MARK', status: 'ABSENT' })}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-danger bg-danger-bg px-3 text-xs font-semibold text-danger-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
      >
        <UserX size={14} strokeWidth={2} aria-hidden="true" />
        <span>{t('actions.mark_absent')}</span>
      </button>
    </div>
  );

  return (
    <div className="min-w-0">
      <div className="space-y-3 md:hidden" data-testid="manager_attendance_staff-mobile-cards">
        {roster.map((staff) => {
          const rec = byStaffId.get(staff.id);
          return (
            <article key={staff.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-text-primary truncate">{staff.name}</p>
                  <p className="text-xs text-text-secondary">
                    {displayValue(staff.roleLabel)} · <span className="font-mono">{displayValue(staff.staffCode)}</span>
                  </p>
                  {staff.shiftTiming ? (
                    <p className="mt-0.5 text-xs text-text-muted">{staff.shiftTiming}</p>
                  ) : null}
                </div>
                <span className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getStaffStatusBadgeClass(rec?.status)}`}>
                  {rec ? t(`statuses.${rec.status}`) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-text-secondary font-mono">
                <span>
                  {t('table.check_in_out')}: {formatStaffPunchTime(rec?.checkInAt)} / {formatStaffPunchTime(rec?.checkOutAt)}
                </span>
                <span>{rec?.totalHours && Number(rec.totalHours) > 0 ? `${rec.totalHours}h` : '—'}</span>
              </div>
              {renderActions(staff)}
            </article>
          );
        })}
      </div>

      <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-left text-sm" data-testid="manager_attendance_staff-table">
          <thead className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary whitespace-nowrap">
            <tr>
              <th className="p-3 font-semibold">{t('table.staff')}</th>
              <th className="p-3 font-semibold">{t('table.role')}</th>
              <th className="p-3 font-semibold">{t('table.shift')}</th>
              <th className="p-3 font-semibold">{t('table.status')}</th>
              <th className="p-3 font-semibold">{t('table.check_in_out')}</th>
              <th className="p-3 font-semibold">{t('table.hours')}</th>
              <th className="p-3 font-semibold">{t('table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {roster.map((staff) => {
              const rec = byStaffId.get(staff.id);
              return (
                <tr key={staff.id} className="hover:bg-surface-hover">
                  <td className="p-3 font-semibold text-text-primary">
                    {staff.name}
                    <span className="ml-2 font-mono text-xs text-text-secondary">{displayValue(staff.staffCode)}</span>
                  </td>
                  <td className="p-3 text-text-secondary">{displayValue(staff.roleLabel)}</td>
                  <td className="p-3 text-xs text-text-secondary">
                    {staff.shiftTiming ? staff.shiftTiming : displayValue(staff.shiftType)}
                  </td>
                  <td className="p-3">
                    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getStaffStatusBadgeClass(rec?.status)}`}>
                      {rec ? t(`statuses.${rec.status}`) : '—'}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-xs text-text-secondary">
                    {formatStaffPunchTime(rec?.checkInAt)} / {formatStaffPunchTime(rec?.checkOutAt)}
                  </td>
                  <td className="p-3 font-mono text-xs text-text-secondary">
                    {rec?.totalHours && Number(rec.totalHours) > 0 ? `${rec.totalHours}h` : '—'}
                  </td>
                  <td className="p-3">{renderActions(staff)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
