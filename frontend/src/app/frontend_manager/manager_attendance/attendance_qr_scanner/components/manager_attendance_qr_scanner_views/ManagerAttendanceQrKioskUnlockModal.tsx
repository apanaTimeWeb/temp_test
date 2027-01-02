'use client';
// RESPONSIBILITY: Accessible kiosk exit dialog verifying an ephemeral manager-set session PIN (never a hardcoded secret).

import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import { useManagerAttendanceQrScannerDialogA11y } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/hooks/useManagerAttendanceQrScannerDialogA11y';
import { Eye, EyeOff, Lock, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

interface ManagerAttendanceQrKioskUnlockModalProps {
  hasSessionPin: boolean;
  unlockPin: string;
  onUnlockPinChange: (val: string) => void;
  onClose: () => void;
  onUnlockKiosk: () => void;
}

export function ManagerAttendanceQrKioskUnlockModal({
  hasSessionPin,
  unlockPin,
  onUnlockPinChange,
  onClose,
  onUnlockKiosk,
}: ManagerAttendanceQrKioskUnlockModalProps) {
  const tUi = useTranslations('manager.manager_qr_scanner.ui');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [showUnlockPin, setShowUnlockPin] = useState(false);
  useManagerAttendanceQrScannerDialogA11y(true, dialogRef, onClose);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-kiosk-title"
      className="fixed inset-0 z-40 bg-overlay flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-sm rounded-2xl bg-card border border-border p-5 shadow-dialog space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 id="unlock-kiosk-title" className="text-sm font-bold text-text-primary flex items-center gap-2">
            <Lock size={16} className="text-success-text" aria-hidden="true" />
            <span>{tUi(hasSessionPin ? 'unlock_modal_title_pin' : 'unlock_modal_title_confirm')}</span>
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={tUi('close_modal')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface-hover cursor-pointer"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-text-secondary">
          {tUi(hasSessionPin ? 'unlock_modal_desc_pin' : 'unlock_modal_desc_confirm')}
        </p>

        {hasSessionPin && (
          <div className="space-y-1.5">
            <label htmlFor="manager-kiosk-unlock-pin" className="sr-only">
              {tUi('unlock_pin_label')}
            </label>
            <div className="relative">
              <input
                maxLength={MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SESSION_PIN_MAX}
                id="manager-kiosk-unlock-pin"
                name="kioskUnlockPin"
                type={showUnlockPin ? 'text' : 'password'}
                autoComplete="off"
                placeholder={tUi('unlock_pin_placeholder')}
                value={unlockPin}
                onChange={(e) => onUnlockPinChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onUnlockKiosk();
                  }
                }}
                className="min-h-11 w-full text-center text-lg tracking-widest font-mono py-2 pl-11 pr-11 rounded-xl bg-surface-highlight border border-border text-text-primary outline-none focus:border-border-focus"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowUnlockPin((prev) => !prev)}
                aria-label={tUi(showUnlockPin ? 'hide_pin' : 'show_pin')}
                aria-pressed={showUnlockPin}
                className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center rounded-r-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {showUnlockPin ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-11 py-2 text-xs font-semibold rounded-xl bg-surface-highlight text-text-secondary hover:bg-surface-hover hover:text-text-primary cursor-pointer"
          >
            {tUi('cancel')}
          </button>
          <button
            type="button"
            onClick={onUnlockKiosk}
            className="flex-1 min-h-11 py-2 text-xs font-bold rounded-xl bg-success text-on-primary cursor-pointer"
          >
            {tUi(hasSessionPin ? 'unlock_action' : 'exit_kiosk_confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}
