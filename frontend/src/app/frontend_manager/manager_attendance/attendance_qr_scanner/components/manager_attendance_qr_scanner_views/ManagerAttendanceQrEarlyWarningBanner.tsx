'use client';
// RESPONSIBILITY: Render localized early-shift restriction alert dialog with dismiss and manager override actions.

import type { EarlyEntryWarningData } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceQrEarlyWarningBannerProps {
  warning: EarlyEntryWarningData;
  onDismiss: () => void;
  onOverride: (explicitSmartId: string) => void;
  isBusy?: boolean;
}

export function ManagerAttendanceQrEarlyWarningBanner({
  warning,
  onDismiss,
  onOverride,
  isBusy = false,
}: ManagerAttendanceQrEarlyWarningBannerProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');

  return (
    <div
      role="alertdialog"
      aria-modal="false"
      aria-labelledby="early-entry-title"
      className="p-4 sm:p-5 rounded-2xl border-2 border-danger bg-danger-bg text-danger-text space-y-3"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-danger text-on-danger shrink-0">
          <ShieldAlert size={22} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 id="early-entry-title" className="text-base font-extrabold text-danger-text">
            {tUi('early_warning_title')}
          </h3>
          <p className="text-xs text-text-secondary mt-1">
            {tUi('early_warning_body', {
              name: warning.studentName || warning.smartId,
              smartId: warning.smartId,
              shift: warning.shiftName || '—',
              window: warning.shiftWindow || '—',
              time: warning.currentTimeStr || '—',
              hours: warning.hoursEarly,
            })}
          </p>
          <p className="text-xs text-danger-text font-semibold mt-1">
            {tUi('early_warning_policy')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1 justify-end">
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-11 px-3.5 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-text-secondary hover:text-text-primary motion-safe:transition-colors cursor-pointer"
        >
          {tUi('early_warning_reject')}
        </button>
        <button
          type="button"
          disabled={isBusy}
          onClick={() => onOverride(warning.smartId)}
          className="min-h-11 px-3.5 py-2 rounded-xl bg-danger text-on-danger text-xs font-bold motion-safe:transition-colors cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {tUi('early_warning_override')}
        </button>
      </div>
    </div>
  );
}
