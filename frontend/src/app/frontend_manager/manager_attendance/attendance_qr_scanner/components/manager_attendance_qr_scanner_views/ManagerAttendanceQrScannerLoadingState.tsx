'use client';
// RESPONSIBILITY: Layout-matching loading skeleton for QR Scanner to prevent CLS.

import { useTranslations } from 'next-intl';

/** Renders a layout-matching skeleton while the QR scanner module initializes. */
export function ManagerAttendanceQrScannerLoadingState() {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  return (
    <div
      className="space-y-6 w-full max-w-full min-w-0"
      role="status"
      aria-busy="true"
      aria-label={tUi('loading_this_section')}
      data-testid="manager_attendance_qr_scanner-loading-state"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="h-8 w-56 rounded-lg bg-surface motion-safe:animate-pulse" />
        <div className="h-11 w-44 rounded-xl bg-surface motion-safe:animate-pulse" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-44 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-52 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
        <div className="min-h-80 rounded-2xl border border-border bg-card p-6 shadow-card space-y-4">
          <div className="h-6 w-40 rounded bg-surface motion-safe:animate-pulse" />
          <div className="h-11 rounded-xl bg-surface motion-safe:animate-pulse" />
          <div className="h-28 rounded-xl bg-surface motion-safe:animate-pulse" />
        </div>
      </div>
    </div>
  );
}
