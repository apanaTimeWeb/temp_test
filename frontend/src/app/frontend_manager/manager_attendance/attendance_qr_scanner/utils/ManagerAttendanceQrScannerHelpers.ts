// RESPONSIBILITY: Singleton audio feedback, JSON/legacy early-shift parsing, and QR response mapping (no fake values).

import type {
  EarlyEntryWarningData,
  QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/types/ManagerAttendanceQrScannerComponentTypes';

export type { EarlyEntryWarningData, QrRecentScanLog };

let sharedAudioContext: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioContextClass();
  }
  if (sharedAudioContext.state === 'suspended') {
    void sharedAudioContext.resume().catch(() => {
      // Browser autoplay policy may block audio resume until direct user gesture.
    });
  }
  return sharedAudioContext;
}

export function playKioskBeep(type: 'success' | 'warning'): void {
  try {
    const ctx = getSharedAudioContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    if (type === 'success') {
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } else {
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.38);
    }
  } catch {
    // Ignore browser autoplay / audio policy restrictions gracefully
  }
}

export function parseEarlyShiftError(message: string): EarlyEntryWarningData | null {
  if (message.startsWith('[EARLY_SHIFT_JSON]')) {
    try {
      const parsed = JSON.parse(message.slice('[EARLY_SHIFT_JSON]'.length)) as Record<string, unknown>;
      const hoursEarly = Number(parsed.hoursEarly);
      return {
        studentName: String(parsed.studentName ?? parsed.smartId ?? '').trim(),
        smartId: String(parsed.smartId ?? '').trim(),
        shiftName: String(parsed.shiftName ?? '').trim(),
        shiftWindow: String(parsed.shiftWindow ?? '').trim(),
        currentTimeStr: String(parsed.currentTimeStr ?? '').trim(),
        hoursEarly: Number.isFinite(hoursEarly) ? hoursEarly : 0,
      };
    } catch {
      return null;
    }
  }
  if (!message.startsWith('[EARLY_SHIFT]|')) return null;
  const parts = message.split('|');
  if (parts.length < 7) return null;
  const [, studentName, smartId, shiftName, shiftWindow, currentTimeStr, hoursEarlyRaw] = parts;
  const hoursEarly = Number(hoursEarlyRaw);
  return {
    studentName: studentName?.trim() || smartId?.trim() || '',
    smartId: smartId?.trim() || '',
    shiftName: shiftName?.trim() || '',
    shiftWindow: shiftWindow?.trim() || '',
    currentTimeStr: currentTimeStr?.trim() || '',
    hoursEarly: Number.isFinite(hoursEarly) ? hoursEarly : 0,
  };
}

export function mapQrScanToRecentLog(row: Record<string, unknown>, fallbackSmartId = ''): QrRecentScanLog {
  const action = row.action === 'CHECK_OUT' || row.status === 'CHECKED_OUT' ? 'CHECK_OUT' : 'CHECK_IN';
  const rawTime = (action === 'CHECK_OUT' ? row.outTime : row.inTime) ?? row.outTime ?? row.inTime;
  const time = typeof rawTime === 'string' ? rawTime : '';
  return {
    id: typeof row.id === 'string' ? row.id : undefined,
    studentName: String(row.studentName ?? row.memberName ?? fallbackSmartId ?? ''),
    smartId: String(row.smartId ?? row.memberCode ?? fallbackSmartId.toUpperCase()),
    seat: String(row.seatCode ?? row.seat ?? ''),
    shift: String(row.shiftName ?? row.shift ?? ''),
    action,
    time,
    overrideApplied: Boolean(row.overrideApplied),
  };
}
