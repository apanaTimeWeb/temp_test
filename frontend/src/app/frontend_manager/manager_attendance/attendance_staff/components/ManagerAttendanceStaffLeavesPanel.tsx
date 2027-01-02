'use client';
// RESPONSIBILITY: Staff leave request submission form (Zod-validated) and responsive leave history view (U29-B09, U29-B10).

import {
  STAFF_LEAVE_TYPES,
  type ManagerStaffLeaveRecord,
  type ManagerStaffLeaveType,
  type ManagerStaffRosterItem,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import type { LeaveIntentPayload } from '@/app/frontend_manager/manager_attendance/attendance_staff/hooks/useManagerAttendanceStaffMutations';
import { ManagerStaffLeaveFormSchema } from '@/app/frontend_manager/manager_attendance/attendance_staff/schemas/ManagerAttendanceStaffApiSchema';
import {
  computeInclusiveLeaveDays,
  getStaffStatusBadgeClass,
  resolveStaffApiErrorMessage,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/utils/ManagerAttendanceStaffHelpers';
import { CalendarPlus, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type FormEvent } from 'react';

interface Props {
  readonly defaultDate: string;
  readonly roster: readonly ManagerStaffRosterItem[];
  readonly leaves: readonly ManagerStaffLeaveRecord[];
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly error?: unknown;
  readonly isSubmitting: boolean;
  readonly onRetry: () => void;
  readonly onSubmitLeave: (payload: LeaveIntentPayload) => Promise<unknown>;
}

export function ManagerAttendanceStaffLeavesPanel({
  defaultDate,
  roster,
  leaves,
  isLoading,
  isError,
  error,
  isSubmitting,
  onRetry,
  onSubmitLeave,
}: Props) {
  const t = useTranslations('manager.manager_attendance_staff');
  const [staffId, setStaffId] = useState(roster[0]?.id ?? '');
  const [fromDate, setFromDate] = useState(defaultDate);
  const [toDate, setToDate] = useState(defaultDate);
  const [leaveType, setLeaveType] = useState<ManagerStaffLeaveType>('CASUAL');
  const [reason, setReason] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const previewDays = computeInclusiveLeaveDays(fromDate, toDate);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const parsed = ManagerStaffLeaveFormSchema.safeParse({
      staffId: staffId || roster[0]?.id || '',
      fromDate,
      toDate,
      leaveType,
      reason,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    try {
      await onSubmitLeave(parsed.data);
      setReason('');
    } catch {
      // Handled by mutation toast; keep inputs intact for safe idempotent retry.
    }
  };

  return (
    <div className="space-y-6" data-testid="manager_attendance_staff-leaves-panel">
      <form
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        noValidate
        className="rounded-xl border border-border bg-card p-4 sm:p-5 space-y-4"
        data-testid="manager_attendance_staff-leave-form"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-text-primary">
            <CalendarPlus size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
            <span>{t('leaves.form_title')}</span>
          </h2>
          <span className="font-mono text-xs text-text-secondary">
            {t('leaves.days_preview', { days: previewDays })}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="mgr-staff-leave-member" className="block text-xs font-medium text-text-secondary">
              {t('leaves.staff_label')}
            </label>
            <select
              id="mgr-staff-leave-member"
              name="staffId"
              value={staffId || roster[0]?.id || ''}
              onChange={(e) => setStaffId(e.target.value)}
              aria-invalid={Boolean(fieldErrors.staffId)}
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              <option value="">{t('leaves.select_staff')}</option>
              {roster.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            {fieldErrors.staffId ? <p className="mt-1 text-xs text-danger-text">{fieldErrors.staffId}</p> : null}
          </div>

          <div>
            <label htmlFor="mgr-staff-leave-type" className="block text-xs font-medium text-text-secondary">
              {t('leaves.type_label')}
            </label>
            <select
              id="mgr-staff-leave-type"
              name="leaveType"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as ManagerStaffLeaveType)}
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              {STAFF_LEAVE_TYPES.map((lt) => (
                <option key={lt} value={lt}>
                  {t(`leave_types.${lt}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="mgr-staff-leave-from" className="block text-xs font-medium text-text-secondary">
              {t('leaves.from_label')}
            </label>
            <input
              id="mgr-staff-leave-from"
              name="fromDate"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.fromDate)}
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
            {fieldErrors.fromDate ? <p className="mt-1 text-xs text-danger-text">{fieldErrors.fromDate}</p> : null}
          </div>

          <div>
            <label htmlFor="mgr-staff-leave-to" className="block text-xs font-medium text-text-secondary">
              {t('leaves.to_label')}
            </label>
            <input
              id="mgr-staff-leave-to"
              name="toDate"
              type="date"
              min={fromDate || undefined}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              aria-invalid={Boolean(fieldErrors.toDate)}
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
            {fieldErrors.toDate ? <p className="mt-1 text-xs text-danger-text">{fieldErrors.toDate}</p> : null}
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="mgr-staff-leave-reason" className="block text-xs font-medium text-text-secondary">
              {t('leaves.reason_label')}
            </label>
            <input
              id="mgr-staff-leave-reason"
              name="reason"
              type="text"
              maxLength={255}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('leaves.reason_placeholder')}
              aria-invalid={Boolean(fieldErrors.reason)}
              className="mt-1 min-h-11 w-full rounded-md border border-border-input bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            />
            {fieldErrors.reason ? <p className="mt-1 text-xs text-danger-text">{fieldErrors.reason}</p> : null}
          </div>
          <button
            type="submit"
            disabled={isSubmitting || roster.length === 0}
            data-testid="manager_attendance_staff-leave-submit"
            className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:opacity-50"
          >
            {isSubmitting ? t('leaves.submitting') : t('leaves.submit')}
          </button>
        </div>
      </form>

      {isError ? (
        <div role="alert" className="rounded-xl border border-danger bg-danger-bg p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-danger-text">
            {resolveStaffApiErrorMessage(error, t('errors.leaves_load_failed'))}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-danger bg-card px-3 text-xs font-semibold text-danger-text"
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>{t('actions.retry')}</span>
          </button>
        </div>
      ) : isLoading ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-text-secondary">
          {t('states.loading_leaves')}
        </div>
      ) : leaves.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-text-secondary">
          {t('states.empty_leaves')}
        </div>
      ) : (
        <div className="space-y-3 md:space-y-0">
          <div className="space-y-3 md:hidden">
            {leaves.map((lv) => (
              <article key={lv.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold text-text-primary">{lv.staffName || '—'}</p>
                  <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getStaffStatusBadgeClass(lv.status)}`}>
                    {['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(String(lv.status).toUpperCase())
                      ? t(`leave_statuses.${String(lv.status).toUpperCase()}`)
                      : lv.status}
                  </span>
                </div>
                <p className="font-mono text-xs text-text-secondary">
                  {lv.fromDate} → {lv.toDate} ({lv.daysCount}d) ·{' '}
                  {STAFF_LEAVE_TYPES.includes(lv.leaveType as ManagerStaffLeaveType)
                    ? t(`leave_types.${lv.leaveType}`)
                    : lv.leaveType}
                </p>
                <p className="text-xs text-text-secondary">{lv.reason}</p>
              </article>
            ))}
          </div>
          <div className="hidden md:block w-full overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full text-left text-sm" data-testid="manager_attendance_staff-leaves-table">
              <thead className="border-b border-border bg-surface-highlight text-xs uppercase text-text-secondary whitespace-nowrap">
                <tr>
                  <th className="p-3 font-semibold">{t('leaves.col_staff')}</th>
                  <th className="p-3 font-semibold">{t('leaves.col_dates')}</th>
                  <th className="p-3 font-semibold">{t('leaves.col_type')}</th>
                  <th className="p-3 font-semibold">{t('leaves.col_days')}</th>
                  <th className="p-3 font-semibold">{t('leaves.col_reason')}</th>
                  <th className="p-3 font-semibold">{t('leaves.col_status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {leaves.map((lv) => (
                  <tr key={lv.id} className="hover:bg-surface-hover">
                    <td className="p-3 font-semibold text-text-primary">{lv.staffName || '—'}</td>
                    <td className="p-3 font-mono text-xs text-text-secondary">{lv.fromDate} → {lv.toDate}</td>
                    <td className="p-3 text-text-secondary">
                      {STAFF_LEAVE_TYPES.includes(lv.leaveType as ManagerStaffLeaveType)
                        ? t(`leave_types.${lv.leaveType}`)
                        : lv.leaveType}
                    </td>
                    <td className="p-3 font-mono text-text-primary">{lv.daysCount}</td>
                    <td className="p-3 text-text-secondary">{lv.reason}</td>
                    <td className="p-3">
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${getStaffStatusBadgeClass(lv.status)}`}>
                        {['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].includes(String(lv.status).toUpperCase())
                          ? t(`leave_statuses.${String(lv.status).toUpperCase()}`)
                          : lv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
