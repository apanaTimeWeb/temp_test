'use client';
// RESPONSIBILITY: Render full-screen locked kiosk mode overlay with manual/USB barcode input, sound toggle, and high-contrast alerts.

import { ManagerAttendanceQrKioskUnlockModal } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrKioskUnlockModal';
import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import { useManagerAttendanceQrScannerDialogA11y } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/hooks/useManagerAttendanceQrScannerDialogA11y';
import type {
  EarlyEntryWarningData,
  QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';
import { displayValue } from '@/lib/display_value';
import { useModalScrollLock } from '@/lib/useModalScrollLock';
import { Lock, QrCode, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';

interface ManagerAttendanceQrKioskOverlayProps {
  manualInput: string;
  onManualInputChange: (val: string) => void;
  isSoundEnabled: boolean;
  onToggleSound: () => void;
  isUnlockModalOpen: boolean;
  onOpenUnlockModal: () => void;
  onCloseUnlockModal: () => void;
  hasSessionPin: boolean;
  unlockPin: string;
  onUnlockPinChange: (val: string) => void;
  onUnlockKiosk: () => void;
  earlyEntryWarning: EarlyEntryWarningData | null;
  onDismissWarning: () => void;
  recentLog: QrRecentScanLog | null;
  onAction: (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly?: boolean) => void;
  isScanning?: boolean;
}

export function ManagerAttendanceQrKioskOverlay({
  manualInput,
  onManualInputChange,
  isSoundEnabled,
  onToggleSound,
  isUnlockModalOpen,
  onOpenUnlockModal,
  onCloseUnlockModal,
  hasSessionPin,
  unlockPin,
  onUnlockPinChange,
  onUnlockKiosk,
  earlyEntryWarning,
  onDismissWarning,
  recentLog,
  onAction,
  isScanning = false,
}: ManagerAttendanceQrKioskOverlayProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  const overlayRef = useRef<HTMLDivElement | null>(null);
  useModalScrollLock(true);
  useManagerAttendanceQrScannerDialogA11y(!isUnlockModalOpen, overlayRef, onOpenUnlockModal);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={tUi('kiosk_overlay_aria')}
      className="fixed inset-0 z-30 bg-page text-text-primary flex flex-col justify-between p-4 sm:p-10 select-none overflow-y-auto"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-success-bg border border-success text-success-text flex items-center justify-center font-bold shrink-0">
            <QrCode size={22} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black tracking-tight text-primary truncate">
              {tUi('kiosk_gate_title')}
            </h2>
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span className="w-2 h-2 rounded-full bg-success motion-safe:animate-pulse shrink-0" aria-hidden="true" />
              <span className="truncate">{tUi('kiosk_status_active')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={tUi(isSoundEnabled ? 'mute_sound' : 'enable_sound')}
            aria-pressed={isSoundEnabled}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card text-text-secondary hover:text-primary cursor-pointer"
            title={tUi(isSoundEnabled ? 'mute_sound' : 'enable_sound')}
          >
            {isSoundEnabled ? <Volume2 size={18} aria-hidden="true" /> : <VolumeX size={18} aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={onOpenUnlockModal}
            className="inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-card hover:bg-surface-hover border border-border text-xs font-semibold text-text-secondary hover:text-primary cursor-pointer motion-safe:transition-colors"
            title={tUi('exit_kiosk_title')}
          >
            <Lock size={14} aria-hidden="true" />
            <span>{tUi('exit_kiosk')}</span>
          </button>
        </div>
      </div>

      <div className="my-auto flex flex-col items-center justify-center text-center py-6 space-y-6">
        <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-3xl border-2 border-success bg-card shadow-card flex flex-col items-center justify-center overflow-hidden p-4">
          <QrCode size={64} className="text-success-text mb-3" aria-hidden="true" />
          <p className="text-sm font-bold text-primary">{tUi('kiosk_prompt_title')}</p>
          <p className="text-xs text-text-secondary mt-1 max-w-[220px]">{tUi('kiosk_prompt_hint')}</p>
          <div className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-success" aria-hidden="true" />
          <div className="absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-success" aria-hidden="true" />
          <div className="absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-success" aria-hidden="true" />
          <div className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-success" aria-hidden="true" />
        </div>

        <div className="w-full max-w-sm space-y-3">
          <label htmlFor="kiosk-barcode-input" className="sr-only">
            {tUi('kiosk_input_label')}
          </label>
          <input
            maxLength={MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SMART_ID_MAX}
            id="kiosk-barcode-input"
            type="text"
            placeholder={tUi('kiosk_input_placeholder')}
            value={manualInput}
            onChange={(e) => onManualInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAction('CHECK_IN');
              }
            }}
            className="min-h-11 w-full text-center text-sm font-mono px-4 py-3 rounded-2xl bg-card border border-border text-primary placeholder:text-text-secondary outline-none focus:border-border-focus"
            autoFocus
          />

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              disabled={isScanning}
              onClick={() => onAction('CHECK_IN')}
              className="min-h-11 px-4 py-2 rounded-xl bg-success text-on-primary text-xs font-bold motion-safe:transition-colors cursor-pointer shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {tUi('action_verify_checkin')}
            </button>
            <button
              type="button"
              disabled={isScanning}
              onClick={() => onAction('CHECK_OUT')}
              className="min-h-11 px-4 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-primary text-xs font-semibold motion-safe:transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {tUi('action_record_checkout')}
            </button>
          </div>
        </div>

        {earlyEntryWarning && (
          <div
            role="alertdialog"
            aria-modal="false"
            className="w-full max-w-lg p-5 rounded-2xl bg-danger-bg border-2 border-danger text-left space-y-3 shadow-card"
          >
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-danger text-on-primary shrink-0">
                <ShieldAlert size={24} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h4 className="text-base font-black text-danger-text">{tUi('kiosk_early_title')}</h4>
                <p className="text-xs text-text-secondary mt-1">
                  {tUi('early_warning_body', {
                    name: earlyEntryWarning.studentName || earlyEntryWarning.smartId,
                    smartId: earlyEntryWarning.smartId,
                    shift: earlyEntryWarning.shiftName || '—',
                    window: earlyEntryWarning.shiftWindow || '—',
                    time: earlyEntryWarning.currentTimeStr || '—',
                    hours: earlyEntryWarning.hoursEarly,
                  })}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onDismissWarning}
                className="min-h-11 px-3.5 py-2 rounded-xl border border-border bg-card hover:bg-surface-hover text-xs font-semibold text-primary cursor-pointer"
              >
                {tUi('early_warning_reject')}
              </button>
              <button
                type="button"
                disabled={isScanning}
                onClick={() => onAction('CHECK_IN', true)}
                className="min-h-11 px-3.5 py-2 rounded-xl bg-danger text-xs font-bold text-on-primary cursor-pointer disabled:opacity-60"
              >
                {tUi('early_warning_override')}
              </button>
            </div>
          </div>
        )}

        {recentLog && !earlyEntryWarning && (
          <div className="w-full max-w-md p-4 rounded-2xl bg-success-bg border border-success text-left space-y-1.5 shadow-card">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-card text-success-text border border-success">
                {tUi(recentLog.action === 'CHECK_IN' ? 'kiosk_gate_checkin' : 'kiosk_gate_checkout')}
              </span>
              <span className="text-xs text-text-secondary font-mono">{displayValue(recentLog.time)}</span>
            </div>
            <h4 className="text-base font-bold text-primary">{displayValue(recentLog.studentName)}</h4>
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary font-mono">
              <span>
                {tUi('label_smart_id')}: <strong className="text-success-text">{displayValue(recentLog.smartId)}</strong>
              </span>
              <span>
                {tUi('label_seat')}: <strong className="text-success-text">{displayValue(recentLog.seat)}</strong>
              </span>
              <span>
                {tUi('label_shift')}: <strong className="text-success-text">{displayValue(recentLog.shift)}</strong>
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-text-secondary border-t border-border pt-4">
        <span>{tUi('kiosk_footer_system')}</span>
        <span>{tUi(isSoundEnabled ? 'kiosk_footer_input_sound_on' : 'kiosk_footer_input_sound_off')}</span>
      </div>

      {isUnlockModalOpen && (
        <ManagerAttendanceQrKioskUnlockModal
          hasSessionPin={hasSessionPin}
          unlockPin={unlockPin}
          onUnlockPinChange={onUnlockPinChange}
          onClose={onCloseUnlockModal}
          onUnlockKiosk={onUnlockKiosk}
        />
      )}
    </div>
  );
}
