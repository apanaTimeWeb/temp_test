'use client';

import type {
AttendanceStatus,
RegularizeAttendanceInput,
StaffAttendanceRecord,
} from '@/app/frontend_admin/admin_staff/staff_attendance/schemas/AdminStaffAttendanceSchema';
import Dialog from '@/app/frontend_admin/components/ui/dialog/Dialog';
import DialogContent from '@/app/frontend_admin/components/ui/dialog/DialogContent';
import DialogDescription from '@/app/frontend_admin/components/ui/dialog/DialogDescription';
import DialogFooter from '@/app/frontend_admin/components/ui/dialog/DialogFooter';
import DialogHeader from '@/app/frontend_admin/components/ui/dialog/DialogHeader';
import DialogTitle from '@/app/frontend_admin/components/ui/dialog/DialogTitle';
import { CheckCircle2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

interface RegularizeModalProps {
  record: StaffAttendanceRecord | null;
  isOpen: boolean;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (input: RegularizeAttendanceInput) => void;
}

export function AdminStaffAttendanceMarkModal({
  record,
  isOpen,
  isSubmitting = false,
  onClose,
  onSubmit,
}: RegularizeModalProps) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');

  const [newStatus, setNewStatus] = useState<AttendanceStatus>('PRESENT');
  const [clockIn, setClockIn] = useState('');
  const [clockOut, setClockOut] = useState('');
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const initKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isOpen || !record) {
      initKeyRef.current = null;
      return;
    }
    if (initKeyRef.current === record.id) return;
    initKeyRef.current = record.id;
    setNewStatus(record.status);
    const toTimeInput = (raw: string | null | undefined, fallback: string) => {
      if (!raw) return fallback;
      const m24 = /^(\d{2}):(\d{2})$/.exec(raw.trim());
      if (m24) return `${m24[1]}:${m24[2]}`;
      const m12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(raw.trim());
      if (m12) {
        let h = Number(m12[1]);
        if (m12[3].toUpperCase() === 'PM' && h < 12) h += 12;
        if (m12[3].toUpperCase() === 'AM' && h === 12) h = 0;
        return `${String(h).padStart(2, '0')}:${m12[2]}`;
      }
      return fallback;
    };
    setClockIn(toTimeInput(record.clockIn, '07:00'));
    setClockOut(toTimeInput(record.clockOut, '15:00'));
    setReason('');
    setReasonError('');
  }, [isOpen, record]);

  if (!record) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!reason.trim()) {
      setReasonError(t('FIELD_REASON_PLACEHOLDER'));
      return;
    }
    setReasonError('');
    onSubmit({
      recordId: record.id,
      newStatus,
      clockIn,
      clockOut: clockOut || undefined,
      reason: reason.trim().slice(0, 255),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isSubmitting) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('MODAL_REGULARIZE_TITLE')}</DialogTitle>
          <DialogDescription>{t('MODAL_REGULARIZE_DESC')}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="rounded-lg border border-border bg-surface p-3">
            <p className="text-sm font-semibold text-text-primary">{record.staffName}</p>
            <p className="text-xs text-text-secondary">{record.role} · {record.branchName}</p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="att-reg-status" className="block text-xs font-semibold text-text-secondary">
              {t('FIELD_STATUS')}
            </label>
            <select
              id="att-reg-status"
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as AttendanceStatus)}
              className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <option value="PRESENT">{t('STATUS_PRESENT')}</option>
              <option value="LATE">{t('STATUS_LATE')}</option>
              <option value="ON_LEAVE">{t('STATUS_ON_LEAVE')}</option>
              <option value="ABSENT">{t('STATUS_ABSENT')}</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="att-reg-in" className="block text-xs font-semibold text-text-secondary">
                {t('FIELD_CLOCK_IN')}
              </label>
              <input
                id="att-reg-in"
                type="time"
                value={clockIn}
                onChange={(e) => setClockIn(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="att-reg-out" className="block text-xs font-semibold text-text-secondary">
                {t('FIELD_CLOCK_OUT')}
              </label>
              <input
                id="att-reg-out"
                type="time"
                value={clockOut}
                onChange={(e) => setClockOut(e.target.value)}
                className="min-h-11 w-full rounded-md border border-border bg-input px-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="att-reg-reason" className="block text-xs font-semibold text-text-secondary">
              {t('FIELD_REASON')}
            </label>
            <textarea maxLength={255}
              id="att-reg-reason"
              rows={2}
              value={reason}
              onChange={(e) => { setReason(e.target.value); if (reasonError) setReasonError(''); }}
              placeholder={t('FIELD_REASON_PLACEHOLDER')}
              aria-invalid={Boolean(reasonError)}
              aria-describedby={reasonError ? 'att-reg-reason-err' : undefined}
              className="w-full rounded-md border border-border bg-input p-3 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            />
            {reasonError && (
              <p id="att-reg-reason-err" role="alert" className="text-xs font-medium text-danger-text">
                {reasonError}
              </p>
            )}
          </div>

          <DialogFooter className="mt-4 flex justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-11 rounded-md border border-border px-4 text-xs font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              {t('BTN_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
            >
              <CheckCircle2 size={15} />
              {t('BTN_CONFIRM_REGULARIZE')}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

interface InspectModalProps {
  record: StaffAttendanceRecord | null;
  isOpen: boolean;
  onClose: () => void;
}

export function AdminStaffAttendanceInspectModal({
  record,
  isOpen,
  onClose,
}: InspectModalProps) {
  const t = useTranslations('ADMIN_STAFF_ATTENDANCE');
  const tOr = (key: string, fallback: string) => (typeof t.has === 'function' && t.has(key) ? t(key) : fallback);

  if (!record) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(record.staffId);
  const staffDisplay = isUuid ? record.staffName : `${record.staffName} (${record.staffId})`;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('MODAL_INSPECT_TITLE')}</DialogTitle>
        </DialogHeader>

        <div className="space-y-3 py-2 text-sm">
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_STAFF')}</span>
            <span className="font-semibold text-text-primary">{staffDisplay}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_ROLE')}</span>
            <span className="font-medium text-text-primary">{record.role}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_BRANCH')}</span>
            <span className="font-medium text-text-primary">{record.branchName}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{tOr('COL_DATE', 'Date')}</span>
            <span className="font-mono font-medium text-text-primary">{record.date || '—'}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_SHIFT')}</span>
            <span className="font-medium text-text-primary">
              {record.shiftType === 'UNASSIGNED' && record.shiftName?.trim()
                ? record.shiftName.trim()
                : tOr(`SHIFT_${record.shiftType}`, record.shiftType)}
              {record.shiftTiming ? ` (${record.shiftTiming})` : ''}
            </span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_CLOCK_IN')}</span>
            <span className="font-mono text-text-primary">{record.clockIn || '—'}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_CLOCK_OUT')}</span>
            <span className="font-mono text-text-primary">{record.clockOut || '—'}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-text-secondary">{t('COL_STATUS')}</span>
            <span className="font-semibold text-primary-text">{tOr(`STATUS_${record.status}`, record.status)}</span>
          </div>
          {record.notes && (
            <div className="rounded-md border border-border bg-surface p-2.5 text-xs text-text-secondary">
              <span className="font-semibold text-text-primary">{tOr('NOTES_LABEL', 'Notes:')} </span>
              {record.notes}
            </div>
          )}
        </div>

        <DialogFooter className="mt-2 flex justify-end border-t border-border pt-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-md bg-primary px-4 text-xs font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('BTN_CLOSE')}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

