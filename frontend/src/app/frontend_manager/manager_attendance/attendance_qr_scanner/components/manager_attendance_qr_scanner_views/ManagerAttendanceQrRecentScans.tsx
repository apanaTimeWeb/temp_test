'use client';
// RESPONSIBILITY: Render persisted today's QR gate check-in/out scans list with empty state.

import type { QrRecentScanLog } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { displayValue } from '@/lib/display_value';
import { Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ManagerAttendanceQrRecentScansProps {
  recentScans: QrRecentScanLog[];
}

export function ManagerAttendanceQrRecentScans({ recentScans }: ManagerAttendanceQrRecentScansProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');

  return (
    <section className="bg-card border border-border rounded-2xl p-6 shadow-card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
          <Clock size={16} className="text-primary-text" aria-hidden="true" />
          <span>{tUi('recent_scans_title')}</span>
        </h2>
        <span className="text-xs font-mono text-text-secondary whitespace-nowrap shrink-0">
          {tUi('recent_scans_count', { count: recentScans.length })}
        </span>
      </div>

      {recentScans.length === 0 ? (
        <p className="text-xs text-text-secondary py-6 text-center">{tUi('recent_scans_empty')}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {recentScans.map((entry, idx) => (
            <div
              key={entry.id ?? `${entry.smartId}-${idx}`}
              className="p-3 rounded-xl border border-border bg-surface-highlight flex items-center justify-between gap-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold text-text-primary truncate">{displayValue(entry.studentName)}</p>
                <p className="text-xs font-mono text-text-secondary truncate">
                  {displayValue(entry.smartId)} · {displayValue(entry.seat)} · {displayValue(entry.shift)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full border ${
                    entry.action === 'CHECK_IN'
                      ? 'bg-success-bg text-success-text border-success'
                      : 'bg-warning-bg text-warning-text border-warning'
                  }`}
                >
                  {tUi(entry.action === 'CHECK_IN' ? 'badge_in_short' : 'badge_out_short')}
                </span>
                <p className="text-xs font-mono text-text-secondary mt-1">{displayValue(entry.time)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
