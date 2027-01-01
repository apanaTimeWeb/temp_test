// RESPONSIBILITY: Salted kiosk session PIN hashing, lockout tracking, and sessionStorage persistence (zero plaintext PIN).

import { KIOSK_LOCK_STORAGE_KEY } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';

export interface KioskLockState {
  locked: boolean;
  pinHash: string | null;
  pinSalt: string | null;
  failedAttempts: number;
  lockUntil: number;
}

export const KIOSK_MAX_FAILED_ATTEMPTS = 5;
export const KIOSK_LOCKOUT_MS = 30_000;

export function generateKioskSalt(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
}

export function isWebCryptoSubtleAvailable(): boolean {
  return typeof crypto !== 'undefined' && Boolean(crypto.subtle);
}

export async function hashKioskPin(pin: string, salt = ''): Promise<string> {
  const raw = pin.trim();
  const salted = salt ? `kiosk:${salt}:${raw}` : `kiosk:${raw}`;
  if (isWebCryptoSubtleAvailable()) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salted));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < salted.length; i += 1) {
    hash = Math.imul(hash ^ salted.charCodeAt(i), 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export function saveKioskLockState(
  locked: boolean,
  pinHash: string | null,
  pinSalt: string | null = null,
  failedAttempts = 0,
  lockUntil = 0,
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!locked) {
      window.sessionStorage.removeItem(KIOSK_LOCK_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(
      KIOSK_LOCK_STORAGE_KEY,
      JSON.stringify({ locked: true, pinHash, pinSalt, failedAttempts, lockUntil }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function readKioskLockState(): KioskLockState {
  const empty: KioskLockState = { locked: false, pinHash: null, pinSalt: null, failedAttempts: 0, lockUntil: 0 };
  if (typeof window === 'undefined') return empty;
  try {
    const raw = window.sessionStorage.getItem(KIOSK_LOCK_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<KioskLockState>;
    return {
      locked: Boolean(parsed.locked),
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : null,
      pinSalt: typeof parsed.pinSalt === 'string' ? parsed.pinSalt : null,
      failedAttempts: typeof parsed.failedAttempts === 'number' && Number.isFinite(parsed.failedAttempts) ? parsed.failedAttempts : 0,
      lockUntil: typeof parsed.lockUntil === 'number' && Number.isFinite(parsed.lockUntil) ? parsed.lockUntil : 0,
    };
  } catch {
    return empty;
  }
}
