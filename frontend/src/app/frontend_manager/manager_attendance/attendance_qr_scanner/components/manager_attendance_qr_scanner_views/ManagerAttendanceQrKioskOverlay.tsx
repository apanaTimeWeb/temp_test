'use client';

import type {
  EarlyEntryWarningData,
  QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { Lock, QrCode, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { ManagerAttendanceQrKioskUnlockModal } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrKioskUnlockModal';

interface ManagerAttendanceQrKioskOverlayProps {
  manualInput: string;
  onManualInputChange: (val: string) => void;
  isSoundEnabled: boolean;
  onToggleSound: () => void;
  isUnlockModalOpen: boolean;
  onOpenUnlockModal: () => void;
  onCloseUnlockModal: () => void;
  unlockPin: string;
  onUnlockPinChange: (val: string) => void;
  onUnlockKiosk: () => void;
  earlyEntryWarning: EarlyEntryWarningData | null;
  onDismissWarning: () => void;
  recentLog: QrRecentScanLog | null;
  onAction: (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly?: boolean) => void;
}

export function ManagerAttendanceQrKioskOverlay({
  manualInput,
  onManualInputChange,
  isSoundEnabled,
  onToggleSound,
  isUnlockModalOpen,
  onOpenUnlockModal,
  onCloseUnlockModal,
  unlockPin,
  onUnlockPinChange,
  onUnlockKiosk,
  earlyEntryWarning,
  onDismissWarning,
  recentLog,
  onAction,
}: ManagerAttendanceQrKioskOverlayProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Locked Kiosk Scanner Screen"
      className="fixed inset-0 z-50 bg-background text-primary flex flex-col justify-between p-4 sm:p-10 select-none overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-success-bg border border-success-border text-success-text flex items-center justify-center font-bold shrink-0">
            <QrCode size={22} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black tracking-tight text-primary truncate">Central Library Entrance Gate</h2>
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse shrink-0" />
              <span className="truncate">Kiosk Tablet Mode Active (Locked)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            className="p-2.5 rounded-xl border border-border bg-card text-text-secondary hover:text-primary cursor-pointer"
            title={isSoundEnabled ? 'Mute Scan Sound' : 'Enable Scan Sound'}
          >
            {isSoundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>

          <button
            type="button"
            onClick={onOpenUnlockModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card hover:bg-surface-hover border border-border text-xs font-semibold text-text-secondary hover:text-primary cursor-pointer motion-safe:transition-colors"
            title="Unlock Kiosk Mode (Manager PIN Required)"
          >
            <Lock size={14} />
            <span>Exit Kiosk</span>
          </button>
        </div>
      </div>

      <div className="my-auto flex flex-col items-center justify-center text-center py-6 space-y-6">
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-3xl border-2 border-success bg-card shadow-2xl flex flex-col items-center justify-center overflow-hidden">
          <div className="absolute inset-x-0 h-1 bg-success shadow-lg motion-safe:animate-pulse top-1/2 -translate-y-1/2" />
          <QrCode size={64} className="text-success mb-3" />
          <p className="text-sm font-bold text-primary">Point QR Code or Tap Card</p>
          <p className="text-xs text-text-secondary mt-1 max-w-[200px]">Keep Smart ID steady within the scanner frame</p>
          <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-success" />
          <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-success" />
          <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-success" />
          <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-success" />
        </div>

        <div className="w-full max-w-sm space-y-2">
          <input
            maxLength={100}
            id="kiosk-barcode-input"
            type="text"
            placeholder="Scan Card / Enter Smart ID..."
            value={manualInput}
            onChange={(e) => onManualInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAction('CHECK_IN');
              }
            }}
            className="w-full text-center text-sm font-mono px-4 py-3 rounded-2xl bg-card border border-border text-primary placeholder:text-text-secondary outline-none focus:border-success"
            autoFocus
          />

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onAction('CHECK_IN')}
              className="px-4 py-2 rounded-xl bg-success hover:bg-success text-on-primary text-xs font-bold motion-safe:transition-all cursor-pointer shadow-md"
            >
              Simulate QR Scan (Check-In)
            </button>
            <button
              type="button"
              onClick={() => onAction('CHECK_OUT')}
              className="px-4 py-2 rounded-xl bg-surface-highlight hover:bg-surface-hover text-primary text-xs font-semibold motion-safe:transition-all cursor-pointer"
            >
              Check-Out
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2 text-xs">
            <button
              type="button"
              onClick={() => onManualInputChange('LIB-001')}
              className="px-2.5 py-1 rounded-lg bg-card border border-border text-text-secondary hover:text-primary cursor-pointer"
            >
              Morning: Rahul (LIB-001)
            </button>
            <button
              type="button"
              onClick={() => onManualInputChange('LIB-005')}
              className="px-2.5 py-1 rounded-lg bg-card border border-border text-text-secondary hover:text-primary cursor-pointer"
            >
              Evening: Vikas (LIB-005)
            </button>
          </div>
        </div>

        {earlyEntryWarning && (
          <div className="w-full max-w-lg p-5 rounded-2xl bg-danger border-2 border-danger text-left space-y-3 shadow-2xl motion-safe:animate-in motion-safe:zoom-in-95">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-danger text-on-primary shrink-0">
                <ShieldAlert size={26} />
              </div>
              <div>
                <h4 className="text-lg font-black text-primary">⛔ ENTRY RESTRICTED: Early Shift Scan</h4>
                <p className="text-xs text-danger mt-1">
                  Student <strong>{earlyEntryWarning.studentName}</strong> ({earlyEntryWarning.smartId}) is enrolled in{' '}
                  <strong>{earlyEntryWarning.shiftName} Shift</strong> ({earlyEntryWarning.shiftWindow}). Scan recorded at{' '}
                  <strong>{earlyEntryWarning.currentTimeStr}</strong>.
                </p>
                <p className="text-xs text-danger font-bold mt-1">
                  Hall gate locked. Early entry is restricted before the designated shift window.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onDismissWarning}
                className="px-3.5 py-1.5 rounded-xl bg-surface-highlight hover:bg-surface-hover text-xs font-semibold text-primary cursor-pointer"
              >
                Dismiss / Keep Gate Locked
              </button>
              <button
                type="button"
                onClick={() => onAction('CHECK_IN', true)}
                className="px-3.5 py-1.5 rounded-xl bg-danger hover:bg-danger text-xs font-bold text-on-primary cursor-pointer"
              >
                Manager Override
              </button>
            </div>
          </div>
        )}

        {recentLog && !earlyEntryWarning && (
          <div className="w-full max-w-md p-4 rounded-2xl bg-success border border-success text-left space-y-1.5 shadow-xl motion-safe:animate-in motion-safe:zoom-in-95">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-success-bg text-success-text border border-success-border">
                {recentLog.action === 'CHECK_IN' ? '✓ GATE OPENED: CHECK-IN' : '✓ GATE OPENED: CHECK-OUT'}
              </span>
              <span className="text-xs text-text-secondary font-mono">{recentLog.time}</span>
            </div>
            <h4 className="text-base font-bold text-primary">{recentLog.studentName}</h4>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary font-mono">
              <span>ID: <strong className="text-success">{recentLog.smartId}</strong></span>
              <span>Seat: <strong className="text-success">{recentLog.seat}</strong></span>
              <span>Shift: <strong className="text-success">{recentLog.shift.split(' ')[0]}</strong></span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary border-t border-border pt-4">
        <span>Central Library Attendance Turnstile System</span>
        <span>Gate Hardware Decoder Connected · Sound Beep Enabled</span>
      </div>

      {isUnlockModalOpen && (
        <ManagerAttendanceQrKioskUnlockModal
          unlockPin={unlockPin}
          onUnlockPinChange={onUnlockPinChange}
          onClose={onCloseUnlockModal}
          onUnlockKiosk={onUnlockKiosk}
        />
      )}
    </div>
  );
}
