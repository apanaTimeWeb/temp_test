'use client';

import { Lock, X } from 'lucide-react';

interface ManagerAttendanceQrKioskUnlockModalProps {
  unlockPin: string;
  onUnlockPinChange: (val: string) => void;
  onClose: () => void;
  onUnlockKiosk: () => void;
}

export function ManagerAttendanceQrKioskUnlockModal({
  unlockPin,
  onUnlockPinChange,
  onClose,
  onUnlockKiosk,
}: ManagerAttendanceQrKioskUnlockModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlock-kiosk-title"
      className="fixed inset-0 z-50 bg-overlay backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-xs rounded-2xl bg-card border border-border p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 id="unlock-kiosk-title" className="text-sm font-bold text-primary flex items-center gap-2">
            <Lock size={16} className="text-success" />
            Admin Unlock PIN
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-text-secondary hover:text-primary cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <p className="text-xs text-text-secondary">
          Enter Manager PIN to unlock tablet and exit kiosk mode (Default: 1234).
        </p>
        <input
          maxLength={32}
          id="manager-kiosk-unlock-pin"
          type="password"
          placeholder="Enter PIN (1234)"
          value={unlockPin}
          onChange={(e) => onUnlockPinChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onUnlockKiosk();
            }
          }}
          className="w-full text-center text-lg tracking-widest font-mono py-2 rounded-xl bg-surface-highlight border border-border text-primary outline-none focus:border-success"
          autoFocus
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2 text-xs font-semibold rounded-xl bg-surface-highlight text-text-secondary hover:bg-surface-hover hover:text-primary cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onUnlockKiosk}
            className="flex-1 py-2 text-xs font-bold rounded-xl bg-success hover:bg-success text-on-primary cursor-pointer"
          >
            Unlock
          </button>
        </div>
      </div>
    </div>
  );
}
