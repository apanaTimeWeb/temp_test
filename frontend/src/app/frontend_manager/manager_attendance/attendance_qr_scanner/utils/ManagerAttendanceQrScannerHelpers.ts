export interface EarlyEntryWarningData {
  studentName: string;
  smartId: string;
  shiftName: string;
  shiftWindow: string;
  currentTimeStr: string;
  hoursEarly: number;
}

export interface QrRecentScanLog {
  id?: string;
  studentName: string;
  smartId: string;
  seat: string;
  shift: string;
  action: 'CHECK_IN' | 'CHECK_OUT';
  time: string;
  warningNote?: string;
}

export function playKioskBeep(type: 'success' | 'warning'): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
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
    // Ignore audio policies gracefully
  }
}

export function parseEarlyShiftError(message: string): EarlyEntryWarningData | null {
  if (!message.startsWith('[EARLY_SHIFT]|')) return null;
  const parts = message.split('|');
  if (parts.length < 7) return null;
  const [, studentName, smartId, shiftName, shiftWindow, currentTimeStr, hoursEarlyRaw] = parts;
  const hoursEarly = Number(hoursEarlyRaw);
  return {
    studentName: studentName || smartId,
    smartId,
    shiftName: shiftName || 'Assigned Shift',
    shiftWindow: shiftWindow || 'Scheduled window',
    currentTimeStr: currentTimeStr || 'Now',
    hoursEarly: Number.isFinite(hoursEarly) ? hoursEarly : 0,
  };
}

export function mapQrScanToRecentLog(row: Record<string, unknown>, fallbackSmartId = ''): QrRecentScanLog {
  const action = row.action === 'CHECK_OUT' || row.status === 'CHECKED_OUT' ? 'CHECK_OUT' : 'CHECK_IN';
  const timeValue =
    (action === 'CHECK_OUT' ? row.outTime : row.inTime) ??
    row.outTime ??
    row.inTime ??
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return {
    id: typeof row.id === 'string' ? row.id : undefined,
    studentName: String(row.studentName ?? row.memberName ?? (fallbackSmartId || 'Student')),
    smartId: String(row.smartId ?? row.memberCode ?? fallbackSmartId.toUpperCase()),
    seat: String(row.seatCode ?? row.seat ?? 'Unassigned'),
    shift: String(row.shiftName ?? row.shift ?? 'Full Day'),
    action,
    time: String(timeValue),
    warningNote: row.overrideApplied ? 'Manager Override: Approved Early Entry' : undefined,
  };
}
