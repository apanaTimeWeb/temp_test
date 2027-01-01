'use client';
// RESPONSIBILITY: Ephemeral salted kiosk lock state, brute-force cooldown & PIN verification in sessionStorage (zero plaintext PIN).

import { MANAGER_ATTENDANCE_QR_SCANNER_LIMITS } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';
import {
  KIOSK_LOCKOUT_MS,
  KIOSK_MAX_FAILED_ATTEMPTS,
  generateKioskSalt,
  hashKioskPin,
  isWebCryptoSubtleAvailable,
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
  const [sessionPinSalt, setSessionPinSalt] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [unlockPin, setUnlockPin] = useState('');

  useEffect(() => {
    const persisted = readKioskLockState();
    if (persisted.locked && persisted.pinHash) {
      setIsKioskMode(true);
      setSessionPinHash(persisted.pinHash);
      setSessionPinSalt(persisted.pinSalt);
      setFailedAttempts(persisted.failedAttempts);
      setLockUntil(persisted.lockUntil);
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
    if (!isWebCryptoSubtleAvailable()) {
      toast.warning('Insecure HTTP origin detected — kiosk lock uses reduced client-side protection. Use HTTPS in production.', {
        id: 'qr-scanner-insecure-kiosk-warning',
      });
    }
    const salt = generateKioskSalt();
    const hash = await hashKioskPin(trimmedPin, salt);
    setSessionPinSalt(salt);
    setSessionPinHash(hash);
    setFailedAttempts(0);
    setLockUntil(0);
    setSessionLockPin('');
    setUnlockPin('');
    setIsKioskMode(true);
    saveKioskLockState(true, hash, salt, 0, 0);
  }, [sessionLockPin, tUi]);

  const verifyOverridePin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!sessionPinHash || Date.now() < lockUntil) return false;
      return (await hashKioskPin(pin, sessionPinSalt ?? '')) === sessionPinHash;
    },
    [lockUntil, sessionPinHash, sessionPinSalt],
  );

  const handleUnlockKiosk = useCallback(async () => {
    const now = Date.now();
    if (now < lockUntil) {
      const waitSec = Math.max(1, Math.ceil((lockUntil - now) / 1000));
      toast.error(`Too many invalid PIN attempts. Try again in ${waitSec}s.`, { id: 'qr-scanner-kiosk-cooldown' });
      return;
    }
    if (hasSessionPin && (await verifyOverridePin(unlockPin))) {
      setIsKioskMode(false);
      setIsUnlockModalOpen(false);
      setSessionPinHash(null);
      setSessionPinSalt(null);
      setFailedAttempts(0);
      setLockUntil(0);
      setUnlockPin('');
      saveKioskLockState(false, null);
      toast.success(tUi('toast_kiosk_exit'), { id: 'qr-scanner-kiosk-exit' });
      return;
    }
    const nextAttempts = failedAttempts + 1;
    const nextLockUntil = nextAttempts >= KIOSK_MAX_FAILED_ATTEMPTS ? now + KIOSK_LOCKOUT_MS : 0;
    const storedAttempts = nextLockUntil > 0 ? 0 : nextAttempts;
    setFailedAttempts(storedAttempts);
    setLockUntil(nextLockUntil);
    saveKioskLockState(true, sessionPinHash, sessionPinSalt, storedAttempts, nextLockUntil);
    toast.error(
      nextLockUntil > 0
        ? `Too many invalid PIN attempts. Unlock paused for ${Math.ceil(KIOSK_LOCKOUT_MS / 1000)}s.`
        : tUi('toast_kiosk_wrong_pin'),
      { id: 'qr-scanner-kiosk-wrong-pin' },
    );
  }, [failedAttempts, hasSessionPin, lockUntil, sessionPinHash, sessionPinSalt, tUi, unlockPin, verifyOverridePin]);

  return {
    isKioskMode, isUnlockModalOpen, setIsUnlockModalOpen,
    sessionLockPin, setSessionLockPin, unlockPin, setUnlockPin,
    hasSessionPin, handleLaunchKiosk, verifyOverridePin, handleUnlockKiosk,
  };
}
