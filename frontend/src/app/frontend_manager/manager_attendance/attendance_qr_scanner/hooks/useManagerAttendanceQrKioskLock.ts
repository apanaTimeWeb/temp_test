'use client';
// RESPONSIBILITY: Ephemeral hashed kiosk lock state & PIN verification persisted in sessionStorage (zero plaintext PIN storage).

import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import {
  hashKioskPin,
  readKioskLockState,
  saveKioskLockState,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrKioskLockHelpers';
import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/lib/toast';

const KIOSK_PIN_DIGITS_RE = /^\d{4,6}$/;

export function useManagerAttendanceQrKioskLock(tUi: (key: string, values?: Record<string, string | number>) => string) {
  const [isKioskMode, setIsKioskMode] = useState(false);
  const [isUnlockModalOpen, setIsUnlockModalOpen] = useState(false);
  const [sessionLockPin, setSessionLockPin] = useState('');
  const [sessionPinHash, setSessionPinHash] = useState<string | null>(null);
  const [unlockPin, setUnlockPin] = useState('');

  useEffect(() => {
    const persisted = readKioskLockState();
    if (persisted.locked && persisted.pinHash) {
      setIsKioskMode(true);
      setSessionPinHash(persisted.pinHash);
    }
  }, []);

  const hasSessionPin = Boolean(sessionPinHash);

  const handleLaunchKiosk = useCallback(async () => {
    const trimmedPin = sessionLockPin.trim();
    if (!KIOSK_PIN_DIGITS_RE.test(trimmedPin)) {
      toast.error(tUi('toast_pin_too_short', { min: MANAGER_ATTENDANCE_QR_SCANNER_LIMITS.SESSION_PIN_MIN }), {
        id: 'qr-scanner-session-pin-invalid',
      });
      return;
    }
    const hash = await hashKioskPin(trimmedPin);
    setSessionPinHash(hash);
    setSessionLockPin('');
    setUnlockPin('');
    setIsKioskMode(true);
    saveKioskLockState(true, hash);
  }, [sessionLockPin, tUi]);

  const verifyOverridePin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!sessionPinHash) return false;
      return (await hashKioskPin(pin)) === sessionPinHash;
    },
    [sessionPinHash],
  );

  const handleUnlockKiosk = useCallback(async () => {
    if (hasSessionPin && (await verifyOverridePin(unlockPin))) {
      setIsKioskMode(false);
      setIsUnlockModalOpen(false);
      setSessionPinHash(null);
      setUnlockPin('');
      saveKioskLockState(false, null);
      toast.success(tUi('toast_kiosk_exit'), { id: 'qr-scanner-kiosk-exit' });
      return;
    }
    toast.error(tUi('toast_kiosk_wrong_pin'), { id: 'qr-scanner-kiosk-wrong-pin' });
  }, [hasSessionPin, tUi, unlockPin, verifyOverridePin]);

  return {
    isKioskMode, isUnlockModalOpen, setIsUnlockModalOpen,
    sessionLockPin, setSessionLockPin, unlockPin, setUnlockPin,
    hasSessionPin, handleLaunchKiosk, verifyOverridePin, handleUnlockKiosk,
  };
}
