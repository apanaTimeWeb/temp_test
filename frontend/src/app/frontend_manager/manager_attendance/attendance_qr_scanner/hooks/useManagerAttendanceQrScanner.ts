'use client';
// DATA FLOW: attendance_qr_scanner page -> this hook -> attendance_qr_scanner.api -> backend; handles live QR scans & early shift warnings.

import { scanManagerAttendanceQr } from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/api/manager_attendance_qr_scanner.api';
import {
  evaluateEarlyShiftEntry,
  playKioskBeep,
  type EarlyEntryWarningData,
  type QrRecentScanLog,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/utils/ManagerAttendanceQrScannerHelpers';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

export function useManagerAttendanceQrScanner(initialSmartId: string) {
  const [manualInput, setManualInput] = useState(initialSmartId);
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [earlyEntryWarning, setEarlyEntryWarning] = useState<EarlyEntryWarningData | null>(null);
  const [recentLog, setRecentLog] = useState<QrRecentScanLog | null>(null);

  const handleManualAction = useCallback(
    (action: 'CHECK_IN' | 'CHECK_OUT', overrideEarly = false) => {
      const query = manualInput.trim().toLowerCase();
      if (!query) {
        toast.error('Please enter a student Smart ID, Barcode, or Name.', { id: 'qr-scanner-empty-input' });
        return;
      }

      const candidateId = manualInput.trim().toUpperCase();
      if (action === 'CHECK_IN' && !overrideEarly) {
        const warning = evaluateEarlyShiftEntry(candidateId, manualInput.trim());
        if (warning) {
          if (isSoundEnabled) playKioskBeep('warning');
          setEarlyEntryWarning(warning);
          toast.error(
            `Early Shift Entry Restricted: ${manualInput.trim()} is assigned to ${warning.shiftName} shift (${warning.shiftWindow}). Scan at ${warning.currentTimeStr} blocked.`,
            { id: `qr-scanner-early-entry-${candidateId}` },
          );
          return;
        }
      }

      void scanManagerAttendanceQr({ smartId: manualInput.trim(), action })
        .then((res) => {
          if (!res.success || !res.data) {
            if (isSoundEnabled) playKioskBeep('warning');
            toast.error(res.message || 'QR scan failed.', { id: 'qr-scanner-live-error' });
            return;
          }
          const d = res.data;
          if (isSoundEnabled) playKioskBeep('success');
          const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          const studentName = String(d.studentName ?? d.memberName ?? manualInput.trim());
          const resolvedSmartId = String(d.smartId ?? d.memberCode ?? candidateId);
          setRecentLog({
            studentName,
            smartId: resolvedSmartId,
            seat: String(d.seatCode ?? d.seat ?? '—'),
            shift: String(d.shiftName ?? d.shift ?? '—'),
            action,
            time,
            warningNote: overrideEarly ? 'Manager Override: Approved Early Entry' : undefined,
          });
          setEarlyEntryWarning(null);
          setManualInput('');
          toast.success(`${action === 'CHECK_IN' ? 'Check-In' : 'Check-Out'} recorded for ${studentName} (${resolvedSmartId}) at ${time}!`, {
            id: `qr-scanner-${action.toLowerCase()}-${resolvedSmartId}`,
          });
        })
        .catch(() => {
          if (isSoundEnabled) playKioskBeep('warning');
          toast.error('Unable to reach QR scanner service.', { id: 'qr-scanner-live-error' });
        });
    },
    [isSoundEnabled, manualInput],
  );

  return {
    manualInput,
    setManualInput,
    isSoundEnabled,
    setIsSoundEnabled,
    earlyEntryWarning,
    setEarlyEntryWarning,
    recentLog,
    handleManualAction,
  };
}
