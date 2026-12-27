// RESPONSIBILITY: Non-reversible kiosk session PIN hashing and sessionStorage lock persistence (zero plaintext PIN).

import { KIOSK_LOCK_STORAGE_KEY } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/constants/ManagerAttendanceQrScannerConstants';

export async function hashKioskPin(pin: string): Promise<string> {
  const raw = pin.trim();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`kiosk:${raw}`));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

export function saveKioskLockState(locked: boolean, pinHash: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!locked) {
      window.sessionStorage.removeItem(KIOSK_LOCK_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(KIOSK_LOCK_STORAGE_KEY, JSON.stringify({ locked: true, pinHash }));
  } catch {
    // Ignore storage quota errors
  }
}

export function readKioskLockState(): { locked: boolean; pinHash: string | null } {
  if (typeof window === 'undefined') return { locked: false, pinHash: null };
  try {
    const raw = window.sessionStorage.getItem(KIOSK_LOCK_STORAGE_KEY);
    if (!raw) return { locked: false, pinHash: null };
    const parsed = JSON.parse(raw) as { locked?: unknown; pinHash?: unknown };
    return { locked: Boolean(parsed.locked), pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : null };
  } catch {
    return { locked: false, pinHash: null };
  }
}
